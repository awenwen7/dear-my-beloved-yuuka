-- Little Things V36. Run once in the existing project's SQL Editor.
-- Only additive. An earlier installation or name collision stops the entire transaction.
begin;

create table public.lt_notebooks (
  book text primary key,
  revision bigint not null default 0,
  document jsonb,
  edited_at timestamptz,
  editor_name text,
  editor_id uuid,
  avatar text,
  constraint lt_format check (document is null or (
    jsonb_typeof(document)='object' and document @> '{"version":1}'::jsonb
    and coalesce(jsonb_typeof(document->'folders')='array',false)
    and coalesce(jsonb_typeof(document->'assets')='array',false)
    and jsonb_array_length(document->'folders')>0))
);
insert into public.lt_notebooks(book) values ('wen');

-- Membership never comes from client-supplied metadata. Reuse the existing slots.
create table public.lt_members (
  book text references public.lt_notebooks(book),
  slot smallint not null,
  display_name text not null,
  can_edit boolean not null default false,
  primary key(book,slot)
);
insert into public.lt_members values ('wen',1,'Wen',true), ('wen',2,'Yuuka',false);

-- Keep the verified encrypted V36 base immutable, independent of editable revisions.
create table public.lt_archive (
  book text not null default 'wen' references public.lt_notebooks(book),
  id bigint generated always as identity primary key,
  body text not null check (length(body)<=4821 and body ~ '^notebook-v1-(part-[0-9]{4}-[a-zA-Z0-9+/=]+|ready-[0-9]+:[a-zA-Z0-9+/=]{44})$'),
  created_at timestamptz not null default now()
);
create unique index lt_one_part on public.lt_archive(book,(case when body like 'notebook-v1-ready-%' then 'ready' else left(body,21) end));

alter table public.lt_notebooks enable row level security;
alter table public.lt_members enable row level security;
alter table public.lt_archive enable row level security;
revoke all on public.lt_notebooks, public.lt_members, public.lt_archive from public, anon, authenticated;
grant select on public.lt_notebooks, public.lt_members, public.lt_archive to authenticated;
grant update (document,revision) on public.lt_notebooks to authenticated;
grant insert (body) on public.lt_archive to authenticated;

create policy lt_self on public.lt_members for select to authenticated
using (exists (select 1 from public.duo_members d where d.account=(select auth.uid()) and d.slot=lt_members.slot));
create policy lt_read on public.lt_notebooks for select to authenticated
using (exists(select 1 from public.lt_members m where m.book=lt_notebooks.book));
create policy lt_write on public.lt_notebooks for update to authenticated
using (exists(select 1 from public.lt_members m where m.book=lt_notebooks.book and m.can_edit))
with check (exists(select 1 from public.lt_members m where m.book=lt_notebooks.book and m.can_edit));
create policy lt_base_read on public.lt_archive for select to authenticated
using (exists(select 1 from public.lt_members m where m.book=lt_archive.book));
create policy lt_base_import on public.lt_archive for insert to authenticated
with check (exists(select 1 from public.lt_members m where m.book=lt_archive.book and m.can_edit));

create function public.lt_record_edit() returns trigger language plpgsql security definer
set search_path='' as $$
declare photo text;
begin
  if new.revision <> old.revision+1 or new.document is null then
    raise exception 'lt_revision_conflict' using errcode='40001';
  end if;
  select d.account,m.display_name,u.raw_user_meta_data->>'duo_avatar'
    into strict new.editor_id,new.editor_name,photo
    from public.duo_members d join public.lt_members m on m.slot=d.slot
    join auth.users u on u.id=d.account
    where d.account=auth.uid() and m.book=old.book and m.can_edit;
  new.avatar := case when photo ~ '^[0-9a-f-]{36}\.jpg$' then photo end;
  new.edited_at := clock_timestamp();
  return new;
end $$;
revoke all on function public.lt_record_edit() from public, anon, authenticated;
create trigger lt_edit before update on public.lt_notebooks for each row execute function public.lt_record_edit();

insert into storage.buckets(id,name,public,allowed_mime_types)
values ('little-things-private','little-things-private',false,
 array['image/webp','image/gif','video/mp4','video/quicktime','video/webm','video/x-m4v']);

-- Restrictive fences apply only to this bucket, even with unrelated permissive policies.
create policy lt_asset_reader on storage.objects for select to authenticated
using (bucket_id='little-things-private' and exists (select 1 from public.lt_members m where m.book=split_part(name,'/',1)));
create policy lt_asset_writer on storage.objects for insert to authenticated
with check (bucket_id='little-things-private' and exists (select 1 from public.lt_members m where m.book=split_part(name,'/',1) and m.can_edit));
create policy lt_read_boundary on storage.objects as restrictive for select to authenticated
using (bucket_id <> 'little-things-private' or exists(select 1 from public.lt_members m where m.book=split_part(name,'/',1)));
create policy lt_insert_boundary on storage.objects as restrictive for insert to authenticated
with check (bucket_id <> 'little-things-private' or (name ~ '^[a-z0-9-]+/[0-9a-f-]{36}\.(webp|gif|mp4|mov|webm|m4v)$'
 and exists(select 1 from public.lt_members m where m.book=split_part(name,'/',1) and m.can_edit)));
create policy lt_no_overwrite on storage.objects as restrictive for update to authenticated
using (bucket_id <> 'little-things-private') with check (bucket_id <> 'little-things-private');
create policy lt_no_delete on storage.objects as restrictive for delete to authenticated
using (bucket_id <> 'little-things-private');
create policy lt_no_guests on storage.objects as restrictive for all to anon
using (bucket_id <> 'little-things-private') with check (bucket_id <> 'little-things-private');

notify pgrst, 'reload schema';
commit;
select 'Little Things ready' as status, book,revision from public.lt_notebooks;
