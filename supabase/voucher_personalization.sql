-- Execute antes de publicar os arquivos do novo fluxo de vouchers.
-- Mantém as políticas de acesso atuais da tabela de pedidos.
begin;
alter table public.spa_orders
    add column if not exists voucher_data jsonb,
    add column if not exists voucher_token_hash text,
    add column if not exists voucher_code text,
    add column if not exists voucher_expires_at timestamptz,
    add column if not exists voucher_redeemed_at timestamptz;
create unique index if not exists spa_orders_voucher_code_unique
    on public.spa_orders (voucher_code) where voucher_code is not null;
comment on column public.spa_orders.voucher_data is 'Personalização validada no servidor e snapshot da experiência adquirida.';
comment on column public.spa_orders.voucher_token_hash is 'SHA-256 de token aleatório. O token original nunca é salvo no banco.';
commit;
