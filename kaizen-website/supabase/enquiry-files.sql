-- Customer files for Custom & Bulk / design requests, and the 5 MB logo limit.
-- Safe to re-run. Run secure-access.sql first (it creates is_admin()).

-- Private bucket: visitors can upload under enquiries/, only a logged-in admin
-- can open the files (the admin Requests page uses short-lived signed links).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('enquiry-files', 'enquiry-files', false, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Anyone can upload enquiry files" ON storage.objects;
CREATE POLICY "Anyone can upload enquiry files"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'enquiry-files' AND name LIKE 'enquiries/%');

DROP POLICY IF EXISTS "Admin can view enquiry files" ON storage.objects;
CREATE POLICY "Admin can view enquiry files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'enquiry-files' AND public.is_admin());

-- LayerHello logos: allow up to 5 MB (was 2 MB).
UPDATE storage.buckets SET file_size_limit = 5242880 WHERE id = 'card-logos';
