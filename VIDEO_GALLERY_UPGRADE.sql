-- Lola video gallery upgrade
-- Run once in Supabase SQL Editor before publishing the updated site.
-- Adds a nullable thumbnail path; existing video files remain untouched.

ALTER TABLE public.album_videos
ADD COLUMN IF NOT EXISTS thumbnail_storage_path text;

-- Move every existing video into the single public-facing gallery.
-- Only metadata is updated; no video object is deleted or re-uploaded.
UPDATE public.album_videos
SET album_id = NULL,
    show_in_section = TRUE;
