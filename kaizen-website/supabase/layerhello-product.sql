-- LayerHello product row (Digital Products).
-- Run once in the Supabase SQL Editor. Safe to re-run: it updates the row.
-- Checkout charges this price, so keep it in step with the launch offer:
-- ₹489 for the first 100 cards, then set price = 1089 and clear the offer:
--   UPDATE products SET price = 1089, original_price = NULL, discount_label = NULL WHERE slug = 'layer-hello';

INSERT INTO products (slug, name, subtitle, description, price, original_price, discount_label, images, image_labels, tag, category, is_active)
VALUES (
  'layer-hello',
  'LayerHello',
  'Personalised Digital Card',
  'Your name on the card, your profile behind it. One tap, or a scan of the QR code, shares your details and your work. Choose from 3 designs, single or multi-colour, and your letter colour. Add your logo for ₹189 more. One-time payment, no yearly fee.',
  489.00,
  1089.00,
  'Launching offer',
  '["/layerhello/layerhello-in-use.jpg", "/layerhello/design-wave.jpg", "/layerhello/design-line.jpg", "/layerhello/design-stripes.jpg"]'::jsonb,
  '["Tap to share", "Wave", "Line", "Stripes"]'::jsonb,
  'New',
  'digital-products',
  true
)
ON CONFLICT (slug) DO UPDATE SET
  name           = EXCLUDED.name,
  subtitle       = EXCLUDED.subtitle,
  description    = EXCLUDED.description,
  price          = EXCLUDED.price,
  original_price = EXCLUDED.original_price,
  discount_label = EXCLUDED.discount_label,
  images         = EXCLUDED.images,
  image_labels   = EXCLUDED.image_labels,
  tag            = EXCLUDED.tag,
  category       = EXCLUDED.category,
  is_active      = EXCLUDED.is_active;

-- ── Customer logos (₹189 add-on) ─────────────────────────────────────────────
-- Public bucket: logo links on orders open directly. Uploads are limited to
-- PNG / JPG / WEBP up to 5 MB, under logos/. Visitors can upload but cannot
-- list, replace or delete files.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('card-logos', 'card-logos', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Anyone can upload card logos" ON storage.objects;
CREATE POLICY "Anyone can upload card logos"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'card-logos' AND name LIKE 'logos/%');
