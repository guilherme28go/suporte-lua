-- Requer 6-hierarquia-papeis.sql

create table if not exists public.sabre_regras (
    id             uuid primary key default gen_random_uuid(),
    tipo           text not null,
    chave          text not null default '',
    titulo         text not null default '',
    descricao      text not null default '',
    cor            text not null default '',
    modo           text not null default 'contem',
    padrao         text not null default '',
    padrao2        text not null default '',
    extra          jsonb not null default '{}'::jsonb,
    ordem          integer not null default 100,
    ativo          boolean not null default true,
    criado_em      timestamptz not null default now(),
    atualizado_em  timestamptz not null default now(),
    atualizado_por text
);

alter table public.sabre_regras drop constraint if exists sabre_regras_tipo_ck;
alter table public.sabre_regras add constraint sabre_regras_tipo_ck check (tipo in (
    'status','aeroporto','acao','ax_status','assento_attr','tarifa','robo',
    'ator','osi','remark','ssr','traducao_pax','traducao_remark','alerta','indicio'));
alter table public.sabre_regras drop constraint if exists sabre_regras_modo_ck;
alter table public.sabre_regras add constraint sabre_regras_modo_ck check (modo in ('igual','comeca','contem','regex','palavra'));
alter table public.sabre_regras drop constraint if exists sabre_regras_tamanho_ck;
alter table public.sabre_regras add constraint sabre_regras_tamanho_ck check (
    length(chave) <= 80 and length(titulo) <= 300 and length(descricao) <= 1500 and length(cor) <= 40
    and length(padrao) <= 400 and length(padrao2) <= 400
    and jsonb_typeof(extra) = 'object' and length(extra::text) <= 4000);

create index if not exists idx_sabre_regras_tipo on public.sabre_regras (tipo, ordem);

create unique index if not exists uq_sabre_regras_chave on public.sabre_regras (tipo, chave)
    where tipo in ('status','aeroporto','acao','ax_status','assento_attr','tarifa','robo');

create or replace function public.sabre_regras_conferir()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    new.chave := btrim(new.chave);
    new.padrao := btrim(new.padrao);
    new.padrao2 := btrim(new.padrao2);
    if new.tipo in ('status','aeroporto','acao','ax_status','assento_attr','tarifa','robo','alerta','indicio') and new.chave = '' then
        raise exception 'Preencha o código/chave desta regra.' using errcode = '22023';
    end if;
    if new.tipo in ('osi','remark','ssr','traducao_pax','traducao_remark') and new.padrao = '' then
        raise exception 'Preencha o texto que a regra deve procurar.' using errcode = '22023';
    end if;
    if new.tipo = 'ator' and new.padrao = '' and new.padrao2 = '' then
        raise exception 'Preencha a assinatura ou o texto que identifica quem alterou.' using errcode = '22023';
    end if;
    if new.tipo <> 'robo' and new.titulo = '' then
        raise exception 'Preencha o título/texto da regra.' using errcode = '22023';
    end if;
    new.atualizado_em := now();
    if tg_op = 'INSERT' then new.criado_em := now(); end if;
    new.atualizado_por := coalesce((select p.bp from public.perfis p where p.id = auth.uid()), 'sql');
    return new;
end;
$$;
revoke all on function public.sabre_regras_conferir() from public, anon, authenticated;

drop trigger if exists trg_sabre_regras_conferir on public.sabre_regras;
create trigger trg_sabre_regras_conferir
    before insert or update on public.sabre_regras
    for each row execute function public.sabre_regras_conferir();

drop trigger if exists trg_sabre_regras_auditar on public.sabre_regras;
create trigger trg_sabre_regras_auditar
    after insert or update or delete on public.sabre_regras
    for each row execute function public.auditar();

alter table public.sabre_regras enable row level security;

drop policy if exists sabre_regras_select_anon on public.sabre_regras;
create policy sabre_regras_select_anon on public.sabre_regras for select to anon using (true);
drop policy if exists sabre_regras_select_auth on public.sabre_regras;
create policy sabre_regras_select_auth on public.sabre_regras for select to authenticated using (true);
drop policy if exists sabre_regras_insert_dev on public.sabre_regras;
create policy sabre_regras_insert_dev on public.sabre_regras for insert to authenticated with check (public.is_dev());
drop policy if exists sabre_regras_update_dev on public.sabre_regras;
create policy sabre_regras_update_dev on public.sabre_regras for update to authenticated using (public.is_dev()) with check (public.is_dev());
drop policy if exists sabre_regras_delete_dev on public.sabre_regras;
create policy sabre_regras_delete_dev on public.sabre_regras for delete to authenticated using (public.is_dev());

revoke all on public.sabre_regras from anon, authenticated;
grant select on public.sabre_regras to anon, authenticated;
grant insert, update, delete on public.sabre_regras to authenticated;
