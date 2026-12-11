-- Requer os scripts 6 e 9
-- ATENÇÃO: módulos "js" executam no navegador de todos os visitantes.

create table if not exists public.sabre_modulos (
    id             uuid primary key default gen_random_uuid(),
    nome           text not null,
    tipo           text not null,
    descricao      text not null default '',
    codigo         text not null default '',
    ordem          integer not null default 100,
    ativo          boolean not null default true,
    criado_em      timestamptz not null default now(),
    atualizado_em  timestamptz not null default now(),
    atualizado_por text
);

alter table public.sabre_modulos drop constraint if exists sabre_modulos_tipo_ck;
alter table public.sabre_modulos add constraint sabre_modulos_tipo_ck check (tipo in ('js','css','config'));
alter table public.sabre_modulos drop constraint if exists sabre_modulos_tamanho_ck;
alter table public.sabre_modulos add constraint sabre_modulos_tamanho_ck check (
    length(nome) between 1 and 80 and length(descricao) <= 600 and length(codigo) <= 200000);
create unique index if not exists uq_sabre_modulos_nome on public.sabre_modulos (nome);
create index if not exists idx_sabre_modulos_ordem on public.sabre_modulos (ordem);

create or replace function public.sabre_modulos_conferir()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    new.nome := btrim(new.nome);
    if new.tipo = 'config' then
        begin
            if jsonb_typeof(new.codigo::jsonb) <> 'object' then raise exception 'Os ajustes precisam ser um objeto JSON.' using errcode = '22023'; end if;
        exception when invalid_text_representation then
            raise exception 'Os ajustes não são um JSON válido.' using errcode = '22023';
        end;
    end if;
    new.atualizado_em := now();
    if tg_op = 'INSERT' then new.criado_em := now(); end if;
    new.atualizado_por := coalesce((select p.bp from public.perfis p where p.id = auth.uid()), 'sql');
    return new;
end;
$$;
revoke all on function public.sabre_modulos_conferir() from public, anon, authenticated;

drop trigger if exists trg_sabre_modulos_conferir on public.sabre_modulos;
create trigger trg_sabre_modulos_conferir before insert or update on public.sabre_modulos
    for each row execute function public.sabre_modulos_conferir();

-- O histórico guarda apenas metadados, sem o código
create or replace function public.auditar_sabre_modulos()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare v_bp text; v_papel text; v_antes jsonb; v_depois jsonb; v_ref jsonb;
begin
    if tg_op = 'UPDATE' and (to_jsonb(old) - 'atualizado_em') = (to_jsonb(new) - 'atualizado_em') then return null; end if;
    select p.bp, p.role into v_bp, v_papel from public.perfis p where p.id = auth.uid();
    if tg_op in ('UPDATE','DELETE') then v_antes  := jsonb_build_object('id', old.id, 'nome', old.nome, 'tipo', old.tipo, 'ativo', old.ativo, 'bytes', length(old.codigo)); end if;
    if tg_op in ('INSERT','UPDATE') then v_depois := jsonb_build_object('id', new.id, 'nome', new.nome, 'tipo', new.tipo, 'ativo', new.ativo, 'bytes', length(new.codigo)); end if;
    v_ref := coalesce(v_depois, v_antes);
    insert into public.portal_auditoria (bp, papel, tabela, acao, registro, antes, depois)
    values (coalesce(v_bp, 'sql'), v_papel, tg_table_name, tg_op, v_ref->>'id', v_antes, v_depois);
    return null;
end;
$$;
revoke all on function public.auditar_sabre_modulos() from public, anon, authenticated;

drop trigger if exists trg_sabre_modulos_auditar on public.sabre_modulos;
create trigger trg_sabre_modulos_auditar after insert or update or delete on public.sabre_modulos
    for each row execute function public.auditar_sabre_modulos();

alter table public.sabre_modulos enable row level security;

drop policy if exists sabre_modulos_select_anon on public.sabre_modulos;
create policy sabre_modulos_select_anon on public.sabre_modulos for select to anon using (true);
drop policy if exists sabre_modulos_select_auth on public.sabre_modulos;
create policy sabre_modulos_select_auth on public.sabre_modulos for select to authenticated using (true);
drop policy if exists sabre_modulos_insert_dev on public.sabre_modulos;
create policy sabre_modulos_insert_dev on public.sabre_modulos for insert to authenticated with check (public.is_dev());
drop policy if exists sabre_modulos_update_dev on public.sabre_modulos;
create policy sabre_modulos_update_dev on public.sabre_modulos for update to authenticated using (public.is_dev()) with check (public.is_dev());
drop policy if exists sabre_modulos_delete_dev on public.sabre_modulos;
create policy sabre_modulos_delete_dev on public.sabre_modulos for delete to authenticated using (public.is_dev());

revoke all on public.sabre_modulos from anon, authenticated;
grant select on public.sabre_modulos to anon, authenticated;
grant insert, update, delete on public.sabre_modulos to authenticated;
