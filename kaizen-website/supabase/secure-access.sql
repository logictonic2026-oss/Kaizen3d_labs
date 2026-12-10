-- Tightens database access. Safe to re-run. Run this BEFORE enquiry-files.sql.
-- Safe with the current live code. The last step, private-orders.sql, removes
-- public reading of orders: run it only once the new website code is live.
--
-- Before: anyone could read every order and order item, anyone could change any
-- promo code, and every logged-in account counted as admin (sign-ups are open).
-- After:  only accounts listed in admin_users are admins; customers see an order
--         only through get_order (full order ID) or track_order (order ID + email).

-- ── Admins ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id    uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY; -- no policies: not readable through the API

-- The store owner's account. To add an admin later:
--   INSERT INTO public.admin_users (user_id) SELECT id FROM auth.users WHERE email = '...';
INSERT INTO public.admin_users (user_id)
SELECT id FROM auth.users WHERE id = '003bf78c-14bf-4d9d-966f-eedb5b652966'
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()) $$;

REVOKE ALL ON FUNCTION public.is_admin() FROM public;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ── Products ─────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admin can view all products" ON public.products;
CREATE POLICY "Admin can view all products" ON public.products FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admin can insert products" ON public.products;
CREATE POLICY "Admin can insert products" ON public.products FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admin can update products" ON public.products;
CREATE POLICY "Admin can update products" ON public.products FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admin can delete products" ON public.products;
CREATE POLICY "Admin can delete products" ON public.products FOR DELETE TO authenticated USING (public.is_admin());

-- ── Product images ───────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admin can upload product images" ON storage.objects;
CREATE POLICY "Admin can upload product images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());
DROP POLICY IF EXISTS "Admin can update product images" ON storage.objects;
CREATE POLICY "Admin can update product images" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin());
DROP POLICY IF EXISTS "Admin can delete product images" ON storage.objects;
CREATE POLICY "Admin can delete product images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin());

-- ── Promo codes ──────────────────────────────────────────────────────────────
-- Checkout counts a use through increment_promo_usage(); visitors cannot edit codes.
DROP POLICY IF EXISTS "Public can increment promo uses" ON public.promo_codes;
DROP POLICY IF EXISTS "Admin can manage promo codes" ON public.promo_codes;
CREATE POLICY "Admin can manage promo codes" ON public.promo_codes FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ── Requests (design_enquiries) ──────────────────────────────────────────────
DROP POLICY IF EXISTS "Admin can view design enquiries" ON public.design_enquiries;
CREATE POLICY "Admin can view design enquiries" ON public.design_enquiries FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admin can update design enquiries" ON public.design_enquiries;
CREATE POLICY "Admin can update design enquiries" ON public.design_enquiries FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ── Orders ───────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admin can view orders" ON public.orders;
CREATE POLICY "Admin can view orders" ON public.orders FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admin can update orders" ON public.orders;
CREATE POLICY "Admin can update orders" ON public.orders FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin can view order items" ON public.order_items;
CREATE POLICY "Admin can view order items" ON public.order_items FOR SELECT TO authenticated USING (public.is_admin());

-- Pay-later checkout adds items right after creating its order. Visitors can no
-- longer read orders, so the check runs here, and only for a new non-Razorpay order.
CREATE OR REPLACE FUNCTION public.order_accepts_items(p_order_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = p_order_id
      AND o.payment_method <> 'razorpay'
      AND o.created_at > now() - interval '1 hour'
  )
$$;
REVOKE ALL ON FUNCTION public.order_accepts_items(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.order_accepts_items(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can create order items" ON public.order_items;
CREATE POLICY "Anyone can create order items" ON public.order_items FOR INSERT TO public
  WITH CHECK (public.order_accepts_items(order_id));

-- One order with its items, without the payment signature.
CREATE OR REPLACE FUNCTION public.order_json(p_order public.orders)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT (to_jsonb(p_order) - 'razorpay_signature')
    || jsonb_build_object('order_items', COALESCE(
         (SELECT jsonb_agg(to_jsonb(i)) FROM public.order_items i WHERE i.order_id = p_order.id),
         '[]'::jsonb))
$$;
REVOKE ALL ON FUNCTION public.order_json(public.orders) FROM public;

-- Order confirmation page: the full order ID (a random UUID) is the key.
CREATE OR REPLACE FUNCTION public.get_order(p_order_id uuid)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT public.order_json(o) FROM public.orders o WHERE o.id = p_order_id $$;
REVOKE ALL ON FUNCTION public.get_order(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.get_order(uuid) TO anon, authenticated;

-- Track Order page: order ID (full, or at least its first 8 characters) plus the order's email.
CREATE OR REPLACE FUNCTION public.track_order(p_ref text, p_email text)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  ref   text := lower(regexp_replace(coalesce(p_ref, ''), '[\s#]', '', 'g'));
  email text := lower(trim(coalesce(p_email, '')));
  found public.orders;
BEGIN
  IF ref !~ '^[0-9a-f-]{8,36}$' OR email = '' THEN
    RETURN NULL;
  END IF;
  SELECT * INTO found FROM public.orders o
  WHERE o.id::text LIKE ref || '%' AND lower(o.customer_email) = email
  ORDER BY o.created_at DESC
  LIMIT 1;
  IF found.id IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN public.order_json(found);
END;
$$;
REVOKE ALL ON FUNCTION public.track_order(text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.track_order(text, text) TO anon, authenticated;
