-- Order/payment mutations must go through authenticated server routes.
-- Server routes use the service-role client; browser clients only read their
-- own orders and related records.
drop policy if exists "orders: customer create" on public.orders;
drop policy if exists "orders: owner worker update" on public.orders;
drop policy if exists "order_items: customer insert" on public.order_items;
drop policy if exists "payments: own or staff" on public.payments;
drop policy if exists "deliveries: staff manage" on public.deliveries;

create policy "payments: own or staff read"
on public.payments for select to authenticated
using (
  exists (
    select 1
    from public.orders o
    where o.id = order_id
      and (
        o.user_id = auth.uid()
        or public.current_user_role() in ('owner', 'worker')
      )
  )
);
