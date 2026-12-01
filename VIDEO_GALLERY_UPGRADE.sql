-- Lola video album upgrade
-- Run once in Supabase SQL Editor before publishing these files.
-- Existing video files are not deleted or re-uploaded.

ALTER TABLE public.album_videos
ADD COLUMN IF NOT EXISTS thumbnail_storage_path text;

-- Video album is a single gallery in the website, separate from photo albums.
-- Keep every existing video visible in that gallery.
UPDATE public.album_videos
SET album_id = NULL,
    show_in_section = TRUE;
