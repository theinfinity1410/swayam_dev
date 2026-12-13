-- Ventures (stealth_startup) and open source (open_source) are edited
-- from /admin. The original site_content table never had these columns,
-- so those saves fail with Postgres 42703.
--
-- Run this once in the Supabase SQL editor. It is safe to run again.

alter table public.site_content
  add column if not exists open_source jsonb;

alter table public.site_content
  add column if not exists stealth_startup jsonb;

-- If a save landed before these columns existed, the editor parked the
-- list on seo._extra so the rest of the row could still be written.
-- Copy that across now that the real columns are there. A later edit
-- writes the column directly.
update public.site_content
set open_source = seo -> '_extra' -> 'open_source'
where open_source is null
  and jsonb_typeof(seo -> '_extra' -> 'open_source') = 'array';

update public.site_content
set stealth_startup = seo -> '_extra' -> 'stealth_startup'
where stealth_startup is null
  and jsonb_typeof(seo -> '_extra' -> 'stealth_startup') = 'array';
