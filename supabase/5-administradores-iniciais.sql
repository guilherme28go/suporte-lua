-- Requer 1-agentes.sql

do $$ begin
    if to_regclass('public.perfis') is null then
        raise exception 'Rode primeiro o 1-agentes.sql (a tabela public.perfis nao existe).';
    end if;
end $$;

create table if not exists public.admins_bps (
    bp         text primary key check (bp ~ '^[0-9]{3,15}$'),
    observacao text,
    criado_em  timestamptz not null default now()
);

alter table public.admins_bps enable row level security;
revoke all on public.admins_bps from anon, authenticated;

create or replace function public.promover_admin_novo_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if exists (select 1 from public.admins_bps where bp = new.bp) then
        new.role := 'administrador';
    end if;
    return new;
end;
$$;

revoke all on function public.promover_admin_novo_perfil() from public, anon, authenticated;

drop trigger if exists trg_perfis_promover_admin on public.perfis;
create trigger trg_perfis_promover_admin
    before insert on public.perfis
    for each row execute function public.promover_admin_novo_perfil();

-- EDITE: BPs dos administradores
insert into public.admins_bps (bp, observacao) values
    ('SEU_BP_AQUI', 'Administrador principal')
on conflict (bp) do nothing;

update public.perfis
   set role = 'administrador'
 where bp in (select bp from public.admins_bps)
   and role <> 'administrador';

select bp, nome, role from public.perfis where role = 'administrador' order by bp;

-- Para remover um administrador:
-- delete from public.admins_bps where bp = '123456';
-- update public.perfis set role = 'agente' where bp = '123456';
