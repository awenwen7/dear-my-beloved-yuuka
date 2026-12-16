// Run against an isolated in-memory Postgres with @electric-sql/pglite installed.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const sql = (s) => db.exec(s);
const uid = (n) => "00000000-0000-4000-b000-00000000000" + n;
const as = (n) =>
  sql("reset role;set request.test='" + uid(n) + "';set role " + (n ? "authenticated" : "anon"));
await sql(`create role anon;create role authenticated; create schema auth;create schema storage;
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.test')::uuid$$;
create table auth.users(id uuid,raw_user_meta_data jsonb);
create table public.duo_members(account uuid,slot smallint);
create table storage.buckets(id text primary key,name text,public boolean,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);alter table storage.objects enable row level security;
grant usage on schema auth,storage to anon,authenticated;
grant select on public.duo_members to authenticated;
grant all on storage.objects to anon,authenticated;
create policy old_broad on storage.objects for all using(true) with check(true);
insert into storage.objects values ('other','keep');
insert into public.duo_members values ('${uid(1)}',1),('${uid(2)}',2);
insert into auth.users values ('${uid(1)}','{"duo_avatar":"${uid(1)}.jpg"}');`);
const file = readFileSync("supabase/migrations/001_little_things.sql", "utf8");
await sql(file);
const rows = async (query) => (await db.query(query)).rows;
const write =
  'update public.lt_notebooks set revision=1,document=\'{"version":1,"folders":[{}],"assets":[]}\' returning *';
const photo =
  "insert into storage.objects values ('little-things-private','wen/" + uid(3) + ".webp')";
const insert = "insert into public.lt_archive(body) values ('notebook-v1-part-0000-YQ==')";
await as(1);
const [updated] = await rows(write);
assert.equal(updated.editor_name, "Wen");
assert.equal(updated.avatar, uid(1) + ".jpg");
assert.ok(updated.edited_at);
await assert.rejects(sql(write), /lt_revision_conflict/);
await assert.rejects(sql("update public.lt_notebooks set editor_name='bad'"));
await sql(photo);
await sql(insert);
await assert.rejects(sql(insert));
await assert.rejects(sql("update public.lt_members set can_edit=true"));
await assert.rejects(sql("update public.lt_archive set body='bad'"));
await sql("delete from storage.objects where bucket_id='little-things-private'");
for (const n of [2, 3, 0]) {
  await as(n);
  if (n) {
    assert.equal((await rows("select * from public.lt_notebooks")).length, n === 2 ? 1 : 0);
    assert.equal((await rows("select * from public.lt_archive")).length, n === 2 ? 1 : 0);
    assert.equal((await rows(write)).length, 0);
  } else
    for (const q of ["select * from public.lt_notebooks", "select * from public.lt_archive", write])
      await assert.rejects(sql(q));
  await assert.rejects(sql(insert));
  await assert.rejects(sql(photo));
  assert.equal((await rows("select * from storage.objects")).length, n === 2 ? 2 : 1);
  await sql(
    "insert into storage.objects values ('other','second');delete from storage.objects where name='second'",
  );
}
await db.close();
console.log("PASS permissions, storage fences, metadata, concurrency, old buckets");
