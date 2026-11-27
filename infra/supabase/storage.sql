-- Prashnex — Supabase Storage setup for question illustrations.
-- Run once in the Supabase SQL editor as the project owner, after migrations.
--
-- The bucket is PRIVATE. The NestJS API uploads and signs URLs with the service-role key, which
-- bypasses RLS. No anon/authenticated policies are created on purpose: browsers never talk to
-- Supabase Storage directly and never hold a Supabase key.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'question-assets',
  'question-assets',
  false,
  4194304,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Defense in depth: make sure no public read policy exists for this bucket, even if one was
-- added by hand. Service-role access does not depend on policies.
drop policy if exists "Public question asset reads" on storage.objects;

-- Optional: keep stale objects visible for cleanup jobs.
-- delete from storage.objects
-- where bucket_id = 'question-assets'
--   and created_at < now() - interval '30 days'
--   and name not in (select storage_key from public.question_assets);

-- Verify:
-- select id, public, file_size_limit, allowed_mime_types from storage.buckets
-- where id = 'question-assets';
