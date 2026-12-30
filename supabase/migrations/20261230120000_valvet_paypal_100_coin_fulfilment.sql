-- VALVET PayPal coin fulfilment: 100 coins, idempotent and server-only.
alter table public.coin_orders add column if not exists paypal_order_id text, add column if not exists paypal_capture_id text, add column if not exists credited_at timestamptz;
create unique index if not exists coin_orders_paypal_order_id_uq on public.coin_orders(paypal_order_id) where paypal_order_id is not null;
create unique index if not exists coin_orders_paypal_capture_id_uq on public.coin_orders(paypal_capture_id) where paypal_capture_id is not null;
alter table public.wallet_transactions add column if not exists provider_event_id text;
create unique index if not exists wallet_transactions_provider_event_uq on public.wallet_transactions(provider_event_id) where provider_event_id is not null;
create or replace function public.credit_valvet_paypal_coin_order(p_order_id uuid,p_paypal_capture_id text,p_paypal_event_id text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_order public.coin_orders%rowtype;
begin
 if auth.role()<>'service_role' then raise exception 'not_authorized'; end if;
 if p_paypal_capture_id is null or length(p_paypal_capture_id)<5 or p_paypal_event_id is null or length(p_paypal_event_id)<5 then raise exception 'invalid_paypal_reference'; end if;
 select * into v_order from public.coin_orders where id=p_order_id for update;
 if not found then raise exception 'order_not_found'; end if;
 if v_order.status='paid' and v_order.credited_at is not null then return jsonb_build_object('credited',false,'already_credited',true); end if;
 if v_order.status<>'pending' or v_order.package_code<>'coins_100' then raise exception 'order_not_eligible'; end if;
 update public.coin_orders set status='paid',coins=100,provider_reference=p_paypal_capture_id,paypal_capture_id=p_paypal_capture_id,credited_at=now(),updated_at=now() where id=p_order_id;
 insert into public.wallet_transactions(user_id,order_id,amount_coins,entry_type,idempotency_key,provider_event_id)
 values(v_order.user_id,v_order.id,100,'purchase','paypal_capture:'||p_paypal_capture_id,p_paypal_event_id) on conflict(idempotency_key) do nothing;
 return jsonb_build_object('credited',true,'coins',100);
end; $$;
revoke all on function public.credit_valvet_paypal_coin_order(uuid,text,text) from public,anon,authenticated;
grant execute on function public.credit_valvet_paypal_coin_order(uuid,text,text) to service_role;
