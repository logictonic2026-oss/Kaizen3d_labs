-- Razorpay only: checkout no longer offers UPI or bank transfer, so the browser
-- never creates orders itself. Orders and their items are created only by the
-- razorpay-create-order Edge Function, which uses the service role and skips RLS.
-- Run after secure-access.sql and private-orders.sql.

DROP POLICY IF EXISTS "Anyone can create an order" ON public.orders;
DROP POLICY IF EXISTS "Anyone can create order items" ON public.order_items;
DROP FUNCTION IF EXISTS public.order_accepts_items(uuid);
