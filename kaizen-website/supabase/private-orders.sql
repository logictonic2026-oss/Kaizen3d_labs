-- Final step: customers can no longer read orders directly.
-- Run AFTER secure-access.sql and only once the website code that uses
-- get_order / track_order is live (older code reads orders back after checkout).
-- Admins keep access through "Admin can view orders" / "Admin can view order items".
DROP POLICY IF EXISTS "Anyone can view orders" ON public.orders;
DROP POLICY IF EXISTS "Anyone can view order items" ON public.order_items;
