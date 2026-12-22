begin;
create function public.music_slot() returns int language sql stable security invoker set search_path='' as $$
 select slot::int from public.duo_members where account=auth.uid() and slot in (1,2)
$$;
revoke all on function public.music_slot() from public,anon;
grant execute on function public.music_slot() to authenticated;
create table public.music_tracks(
 id text primary key check (id ~ '^[a-zA-Z0-9_-]{1,80}$'),
 title text not null check(length(trim(title)) between 1 and 240),
 artist text default '',album text default '',year int, duration float8,
 language text not null, type text not null check(type in ('vocal','instrumental')),
 assets jsonb not null default '{}',deleted boolean not null default false,
 purged boolean not null default false,creator int not null, editor int not null, revision int not null,
 position bigint generated always as identity
);
alter table public.music_tracks enable row level security;
revoke all on public.music_tracks from public,anon,authenticated;
grant select,insert,update,delete on public.music_tracks to authenticated;
create policy music_members on public.music_tracks for all to authenticated
 using ((select public.music_slot()) is not null) with check ((select public.music_slot()) is not null);
create function public.music_stamp() returns trigger language plpgsql security invoker set search_path='' as $$
declare k text; v text;
begin
 if tg_op='DELETE' then
   if not old.deleted then raise exception 'Trash first'; end if;
   return old;
 end if;
 new.editor:= public.music_slot();
 if tg_op='INSERT' then new.creator:=new.editor; new.revision:=1;
 else new.creator:=old.creator;new.id:=old.id;new.revision:=old.revision+1; end if;
 if length(new.id)=36 and not (new.assets ?& array['audio','cover']) then raise exception 'Missing media';end if;
 for k,v in select * from jsonb_each_text(new.assets) loop
 if k not in ('audio','cover','original','ja','zh-TW') or v is null or
 v !~ '^[0-9a-f-]{36}[.](mp3|webp|lrc)$' or
 split_part(v,'.',2) <> (case k when 'audio' then 'mp3' when 'cover' then 'webp' else 'lrc' end)
 or not exists(select 1 from storage.objects where bucket_id='music-duo' and name=v)
 then raise exception 'Invalid asset';end if;
 end loop;
 return new;
end $$;
create trigger music_stamp before insert or update or delete on public.music_tracks for each row execute function public.music_stamp();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('music-duo','music-duo',false,52428800,array['audio/mpeg','image/webp','text/plain']);
create policy music_read on storage.objects for select to authenticated
 using(bucket_id='music-duo' and (select public.music_slot()) is not null);
create policy music_upload on storage.objects for insert to authenticated
 with check(bucket_id='music-duo' and (select public.music_slot()) is not null and name ~ '^[0-9a-f-]{36}[.](mp3|webp|lrc)$');
create policy music_cleanup on storage.objects for delete to authenticated
 using(bucket_id='music-duo' and (select public.music_slot()) is not null
 and not exists(select 1 from public.music_tracks t cross join lateral jsonb_each_text(t.assets) a where a.value=storage.objects.name));
create function public.music_unused() returns table(path text) language sql stable security invoker set search_path='' as $$
 select o.name from storage.objects o where o.bucket_id='music-duo'
 and public.music_slot() is not null and o.created_at < now()-interval '1 day'
 and not exists(select 1 from public.music_tracks t cross join lateral jsonb_each_text(t.assets) a where a.value=o.name)
 limit 100
$$;
revoke all on function public.music_unused() from public,anon;
grant execute on function public.music_unused() to authenticated;
commit;
