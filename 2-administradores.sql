-- Requer 1-agentes.sql

do $$ begin
    if to_regclass('public.perfis') is null then
        raise exception 'Rode primeiro o 1-agentes.sql (a tabela public.perfis nao existe).';
    end if;
end $$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (
        select 1 from public.perfis
        where id = auth.uid() and role = 'administrador'
    );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create table if not exists public.gerencia_itens (
    id            uuid primary key default gen_random_uuid(),
    admin_id      uuid not null default auth.uid() references public.perfis (id) on delete cascade,
    tipo          text not null check (tipo in ('link', 'atalho')),
    titulo        text not null check (char_length(titulo) between 1 and 80),
    descricao     text check (descricao is null or char_length(descricao) <= 240),
    url           text not null check (url ~* '^https?://'),
    icone         text not null default 'link' check (icone ~ '^[a-z0-9-]{1,40}$'),
    ordem         integer not null default 0,
    ativo         boolean not null default true,
    criado_em     timestamptz not null default now(),
    atualizado_em timestamptz not null default now()
);

alter table public.gerencia_itens alter column admin_id set default auth.uid();

create index if not exists idx_gerencia_itens_admin
    on public.gerencia_itens (admin_id, tipo, ordem);

drop trigger if exists trg_gerencia_itens_atualizado_em on public.gerencia_itens;
create trigger trg_gerencia_itens_atualizado_em
    before update on public.gerencia_itens
    for each row execute function public.set_atualizado_em();

alter table public.gerencia_itens enable row level security;

drop policy if exists gerencia_itens_select_proprio on public.gerencia_itens;
create policy gerencia_itens_select_proprio on public.gerencia_itens
    for select to authenticated
    using (admin_id = (select auth.uid()) and public.is_admin());

drop policy if exists gerencia_itens_insert_proprio on public.gerencia_itens;
create policy gerencia_itens_insert_proprio on public.gerencia_itens
    for insert to authenticated
    with check (admin_id = (select auth.uid()) and public.is_admin());

drop policy if exists gerencia_itens_update_proprio on public.gerencia_itens;
create policy gerencia_itens_update_proprio on public.gerencia_itens
    for update to authenticated
    using      (admin_id = (select auth.uid()) and public.is_admin())
    with check (admin_id = (select auth.uid()) and public.is_admin());

drop policy if exists gerencia_itens_delete_proprio on public.gerencia_itens;
create policy gerencia_itens_delete_proprio on public.gerencia_itens
    for delete to authenticated
    using (admin_id = (select auth.uid()) and public.is_admin());

revoke all on public.gerencia_itens from anon, authenticated;

grant select, insert, delete on public.gerencia_itens to authenticated;
grant update (tipo, titulo, descricao, url, icone, ordem, ativo)
    on public.gerencia_itens to authenticated;

