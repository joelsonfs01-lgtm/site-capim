begin;

alter table public.spa_promotions add column if not exists week_start date;
create unique index if not exists spa_promotions_week_start_unique
    on public.spa_promotions (week_start) where week_start is not null;

create schema if not exists capim_private;
revoke all on schema capim_private from public;
grant usage on schema capim_private to anon, authenticated, service_role;

-- Intentionally available without a login: this bounded operation may only
-- draw the current week, never a caller-supplied date, service or price.
-- The definer lives outside the exposed API schema; tables gain no new grants.
create or replace function capim_private.weekly_promotion()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
    current_week date := date_trunc('week', statement_timestamp() at time zone 'America/Sao_Paulo')::date;
    promotion public.spa_promotions%rowtype;
    service public.spa_services%rowtype;
    previous_service uuid;
begin
    -- Serializes simultaneous first visits so there is exactly one draw.
    perform pg_advisory_xact_lock(21470810, 1);
    select * into promotion from public.spa_promotions where week_start = current_week;
    if not found then
        select service_id into previous_service from public.spa_promotions
            where week_start < current_week order by week_start desc limit 1;
        select * into service from public.spa_services s
            where s.category in ('massage', 'feet', 'scalp')
                and s.price >= 0.10 and s.price < 'Infinity'::numeric
            order by (s.id is not distinct from previous_service), random() limit 1;
        if not found then
            update public.spa_promotions set active = false where active is true;
            return null;
        end if;
        insert into public.spa_promotions (service_id, promo_price, badge_label, active, week_start)
            values (service.id, round(service.price * 0.90, 2), 'Promoção da Semana', true, current_week)
            returning * into promotion;
    end if;

    select * into service from public.spa_services where id = promotion.service_id
        and category in ('massage', 'feet', 'scalp') and price >= 0.10 and price < 'Infinity'::numeric;
    update public.spa_promotions set active = false where active is true and id <> promotion.id;
    if service.id is null then
        update public.spa_promotions set active = false where id = promotion.id and active is true;
        return null;
    end if;
    -- A catalog price edit keeps the discount at 10%, including at checkout.
    update public.spa_promotions set promo_price = round(service.price * 0.90, 2), active = true
        where id = promotion.id and (promo_price is distinct from round(service.price * 0.90, 2) or active is distinct from true)
        returning * into promotion;
    if not found then
        select * into promotion from public.spa_promotions where week_start = current_week;
    end if;
    return jsonb_build_object(
        'id', promotion.id, 'service_id', service.id,
        'promo_price', promotion.promo_price, 'badge_label', 'Promoção da Semana', 'active', true,
        'week_start', current_week,
        'starts_at', current_week::timestamp at time zone 'America/Sao_Paulo',
        'ends_at', (current_week + 7)::timestamp at time zone 'America/Sao_Paulo',
        'spa_services', jsonb_build_object('id', service.id, 'name', service.name,
            'category', service.category, 'duration', service.duration, 'price', service.price,
            'description', service.description, 'image_url', service.image_url)
    );
end;
$$;
revoke all on function capim_private.weekly_promotion() from public;
grant execute on function capim_private.weekly_promotion() to anon, authenticated, service_role;

create or replace function public.capim_weekly_promotion()
returns jsonb language sql security invoker set search_path = ''
as $$ select capim_private.weekly_promotion(); $$;
revoke all on function public.capim_weekly_promotion() from public;
grant execute on function public.capim_weekly_promotion() to anon, authenticated, service_role;

comment on function public.capim_weekly_promotion() is
    'One persisted random therapy per week, Monday 00:00 America/Sao_Paulo, 10 percent off. No browser clock or scheduler required.';

notify pgrst, 'reload schema';
commit;
