-- Requer os scripts 1, 2, 4 e 5
-- Se rodar o 2 ou o 5 novamente, rode este em seguida

do $$ begin
    if to_regclass('public.perfis') is null then
        raise exception 'Rode primeiro o 1-agentes.sql (a tabela public.perfis nao existe).';
    end if;
    if to_regprocedure('public.is_admin()') is null then
        raise exception 'Rode primeiro o 2-administradores.sql (a funcao public.is_admin() nao existe).';
    end if;
    if to_regclass('public.portal_cards') is null or to_regclass('public.portal_textos') is null then
        raise exception 'Rode primeiro o 4-conteudo-portal.sql (as tabelas do conteudo nao existem).';
    end if;
    if to_regclass('public.admins_bps') is null then
        raise exception 'Rode primeiro o 5-administradores-iniciais.sql (a tabela public.admins_bps nao existe).';
    end if;
end $$;

do $$
declare c record;
begin
    for c in
        select conname from pg_constraint
        where conrelid = 'public.perfis'::regclass and contype = 'c'
          and pg_get_constraintdef(oid) ~* '\mrole\M'
    loop
        execute format('alter table public.perfis drop constraint %I', c.conname);
    end loop;
end $$;

alter table public.perfis
    add constraint perfis_role_check
    check (role in ('agente', 'administrador', 'desenvolvedor'));

comment on column public.perfis.role is
    'agente (padrão), administrador ou desenvolvedor. Só se altera pelo SQL Editor ou pela função definir_papel() (desenvolvedores).';

create table if not exists public.devs_bps (
    bp         text primary key check (bp ~ '^[0-9]{3,15}$'),
    observacao text,
    criado_em  timestamptz not null default now()
);

alter table public.devs_bps enable row level security;
revoke all on public.devs_bps from anon, authenticated;

-- Níveis: visitante 0, agente 1, administrador 2, desenvolvedor 3
create or replace function public.papel_nivel(p text)
returns integer
language sql
immutable
as $$
    select case p when 'desenvolvedor' then 3 when 'administrador' then 2 when 'agente' then 1 else 0 end;
$$;

create or replace function public.nivel_atual()
returns integer
language sql
stable
security definer
set search_path = public
as $$
    select coalesce((select public.papel_nivel(role) from public.perfis where id = auth.uid()), 0);
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select public.nivel_atual() >= 2;
$$;

create or replace function public.is_dev()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select public.nivel_atual() >= 3;
$$;

revoke all on function public.papel_nivel(text) from public;
revoke all on function public.nivel_atual()     from public;
revoke all on function public.is_admin()        from public, anon;
revoke all on function public.is_dev()          from public, anon;
grant execute on function public.papel_nivel(text) to anon, authenticated;
grant execute on function public.nivel_atual()     to anon, authenticated;
grant execute on function public.is_admin()        to authenticated;
grant execute on function public.is_dev()          to authenticated;

create table if not exists public.portal_permissoes (
    area          text primary key check (area ~ '^[a-z][a-z0-9_]{1,30}$'),
    papel_editar  text not null default 'desenvolvedor' check (papel_editar in ('administrador', 'desenvolvedor')),
    descricao     text,
    atualizado_em timestamptz not null default now()
);

drop trigger if exists trg_portal_permissoes_atualizado_em on public.portal_permissoes;
create trigger trg_portal_permissoes_atualizado_em
    before update on public.portal_permissoes
    for each row execute function public.set_atualizado_em();

insert into public.portal_permissoes (area, papel_editar, descricao) values
    ('sistemas',          'administrador', 'Sistemas e Plataformas Operacionais'),
    ('forms',             'administrador', 'Formulários de Atendimento'),
    ('slides',            'administrador', 'Slides Oficiais'),
    ('avisos',            'administrador', 'Avisos Atuais'),
    ('compartilhamentos', 'administrador', 'Compartilhamentos'),
    ('textos',            'administrador', 'Títulos e textos das seções'),
    ('abas',              'administrador', 'Nome, ícone, selo, ordem e visibilidade das abas'),
    ('telefones',         'desenvolvedor', 'Diretório de Telefones'),
    ('scripts',           'desenvolvedor', 'Scripts de Atendimento'),
    ('futuras',           'desenvolvedor', 'Atualizações Futuras'),
    ('cronologia',        'desenvolvedor', 'Cronologia do Site'),
    ('portais',           'desenvolvedor', 'Conteúdo dos portais (abas) personalizados'),
    ('site',              'desenvolvedor', 'Marca, topo, rodapé, relógio e avisos do site'),
    ('tema',              'desenvolvedor', 'Cores e aparência'),
    ('fluxos',            'desenvolvedor', 'Dados dos Fluxos de Atendimento')
on conflict (area) do nothing;

alter table public.portal_permissoes enable row level security;

drop policy if exists portal_permissoes_select_anon on public.portal_permissoes;
create policy portal_permissoes_select_anon on public.portal_permissoes
    for select to anon using (true);

drop policy if exists portal_permissoes_select_auth on public.portal_permissoes;
create policy portal_permissoes_select_auth on public.portal_permissoes
    for select to authenticated using (true);

drop policy if exists portal_permissoes_update_dev on public.portal_permissoes;
create policy portal_permissoes_update_dev on public.portal_permissoes
    for update to authenticated using (public.is_dev()) with check (public.is_dev());

revoke all on public.portal_permissoes from anon, authenticated;
grant select on public.portal_permissoes to anon, authenticated;
grant update (papel_editar) on public.portal_permissoes to authenticated;

-- Área sem regra própria segue a de 'portais'
create or replace function public.pode_editar(p_area text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select public.nivel_atual() >= greatest(2, public.papel_nivel(coalesce(
        (select papel_editar from public.portal_permissoes where area = p_area),
        (select papel_editar from public.portal_permissoes where area = 'portais'),
        'desenvolvedor')));
$$;

revoke all on function public.pode_editar(text) from public, anon;
grant execute on function public.pode_editar(text) to authenticated;

-- Mapeamentos de área usados pelas policies do script 7
create or replace function public.area_da_secao(p_secao text)
returns text language sql immutable as $$
    select case when p_secao in ('sistemas','forms','slides','avisos','compartilhamentos','telefones','scripts','futuras','cronologia')
                then p_secao else 'portais' end;
$$;

create or replace function public.aba_da_secao(p_secao text)
returns text language sql immutable as $$
    select case p_secao when 'avisos' then 'feedback' when 'compartilhamentos' then 'feedback'
                        when 'futuras' then 'feedback' when 'cronologia' then 'feedback' else p_secao end;
$$;

create or replace function public.area_do_texto(p_chave text)
returns text language sql immutable as $$
    select case when p_chave like 'site.%' then 'site' else 'textos' end;
$$;

create or replace function public.area_do_dado(p_chave text)
returns text language sql immutable as $$
    select case when p_chave in ('tema', 'fluxos') then p_chave else 'site' end;
$$;

revoke all on function public.area_da_secao(text), public.aba_da_secao(text),
                       public.area_do_texto(text), public.area_do_dado(text) from public;
grant execute on function public.area_da_secao(text), public.aba_da_secao(text),
                          public.area_do_texto(text), public.area_do_dado(text) to anon, authenticated;

-- Substitui a função do script 5; impede rebaixar quem está nas listas de BPs
create or replace function public.promover_admin_novo_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if exists (select 1 from public.devs_bps where bp = new.bp) then
        new.role := 'desenvolvedor';
    elsif exists (select 1 from public.admins_bps where bp = new.bp) and public.papel_nivel(new.role) < 2 then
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

drop trigger if exists trg_perfis_proteger_papel on public.perfis;
create trigger trg_perfis_proteger_papel
    before update of role on public.perfis
    for each row execute function public.promover_admin_novo_perfil();

create table if not exists public.portal_auditoria (
    id       bigint generated always as identity primary key,
    em       timestamptz not null default now(),
    bp       text,
    papel    text,
    tabela   text not null,
    acao     text not null,
    registro text,
    antes    jsonb,
    depois   jsonb
);

create index if not exists idx_portal_auditoria_em on public.portal_auditoria (em desc);

alter table public.portal_auditoria enable row level security;

drop policy if exists portal_auditoria_select_dev on public.portal_auditoria;
create policy portal_auditoria_select_dev on public.portal_auditoria
    for select to authenticated using (public.is_dev());

revoke all on public.portal_auditoria from anon, authenticated;
grant select on public.portal_auditoria to authenticated;

create or replace function public.auditar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    v_bp text; v_papel text; v_antes jsonb; v_depois jsonb; v_ref jsonb;
begin
    if tg_op = 'UPDATE' and (to_jsonb(old) - 'atualizado_em') = (to_jsonb(new) - 'atualizado_em') then
        return null;
    end if;
    select p.bp, p.role into v_bp, v_papel from public.perfis p where p.id = auth.uid();
    if tg_op in ('UPDATE', 'DELETE') then v_antes  := to_jsonb(old); end if;
    if tg_op in ('INSERT', 'UPDATE') then v_depois := to_jsonb(new); end if;
    -- portal_dados: registra só o tamanho do valor
    if tg_table_name = 'portal_dados' then
        if v_antes  is not null then v_antes  := jsonb_build_object('chave', v_antes->>'chave',  'bytes', length((v_antes->'valor')::text)); end if;
        if v_depois is not null then v_depois := jsonb_build_object('chave', v_depois->>'chave', 'bytes', length((v_depois->'valor')::text)); end if;
    end if;
    v_ref := coalesce(v_depois, v_antes);
    insert into public.portal_auditoria (bp, papel, tabela, acao, registro, antes, depois)
    values (coalesce(v_bp, 'sql'), v_papel, tg_table_name, tg_op,
            coalesce(v_ref->>'id', v_ref->>'chave', v_ref->>'area'), v_antes, v_depois);
    if random() < 0.02 then
        delete from public.portal_auditoria where em < now() - interval '180 days';
    end if;
    return null;
end;
$$;

revoke all on function public.auditar() from public, anon, authenticated;

drop trigger if exists trg_portal_cards_auditar on public.portal_cards;
create trigger trg_portal_cards_auditar
    after insert or update or delete on public.portal_cards
    for each row execute function public.auditar();

drop trigger if exists trg_portal_textos_auditar on public.portal_textos;
create trigger trg_portal_textos_auditar
    after insert or update or delete on public.portal_textos
    for each row execute function public.auditar();

drop trigger if exists trg_portal_permissoes_auditar on public.portal_permissoes;
create trigger trg_portal_permissoes_auditar
    after update on public.portal_permissoes
    for each row execute function public.auditar();

create or replace function public.listar_equipe()
returns table (bp text, nome text, role text, criado_em timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
    if not public.is_dev() then
        raise exception 'Apenas desenvolvedores podem ver a equipe.';
    end if;
    return query
        select p.bp, p.nome, p.role, p.criado_em
        from public.perfis p
        order by public.papel_nivel(p.role) desc, p.nome nulls last, p.bp;
end;
$$;

create or replace function public.definir_papel(p_bp text, p_papel text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
    v_eu   public.perfis%rowtype;
    v_alvo public.perfis%rowtype;
    v_bp   text := trim(coalesce(p_bp, ''));
begin
    if not public.is_dev() then
        raise exception 'Apenas desenvolvedores podem alterar papéis.';
    end if;
    if p_papel is null or p_papel not in ('agente', 'administrador', 'desenvolvedor') then
        raise exception 'Papel inválido.';
    end if;
    select * into v_eu from public.perfis where id = auth.uid();
    select * into v_alvo from public.perfis where bp = v_bp;
    if not found then
        raise exception 'Nenhuma conta com o BP % (a pessoa precisa criar a conta no portal antes).', v_bp;
    end if;
    if v_alvo.id = v_eu.id then
        raise exception 'Você não pode alterar o seu próprio papel (evita ficar sem nenhum desenvolvedor).';
    end if;
    if v_alvo.role = p_papel then
        return p_papel;
    end if;

    if p_papel = 'desenvolvedor' then
        insert into public.devs_bps (bp, observacao) values (v_alvo.bp, 'definido pelo portal') on conflict (bp) do nothing;
    elsif p_papel = 'administrador' then
        delete from public.devs_bps where bp = v_alvo.bp;
        insert into public.admins_bps (bp, observacao) values (v_alvo.bp, 'definido pelo portal') on conflict (bp) do nothing;
    else
        delete from public.devs_bps   where bp = v_alvo.bp;
        delete from public.admins_bps where bp = v_alvo.bp;
    end if;

    update public.perfis set role = p_papel where id = v_alvo.id;

    insert into public.portal_auditoria (bp, papel, tabela, acao, registro, antes, depois)
    values (v_eu.bp, v_eu.role, 'perfis', 'PAPEL', v_alvo.bp,
            jsonb_build_object('role', v_alvo.role), jsonb_build_object('role', p_papel));
    return p_papel;
end;
$$;

revoke all on function public.listar_equipe()           from public, anon;
revoke all on function public.definir_papel(text, text) from public, anon;
grant execute on function public.listar_equipe()           to authenticated;
grant execute on function public.definir_papel(text, text) to authenticated;

create or replace function public.limpar_auditoria(p_dias integer default 90)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
    if not public.is_dev() then
        raise exception 'Apenas desenvolvedores.';
    end if;
    delete from public.portal_auditoria where em < now() - make_interval(days => greatest(coalesce(p_dias, 90), 1));
    get diagnostics n = row_count;
    return n;
end;
$$;

revoke all on function public.limpar_auditoria(integer) from public, anon;
grant execute on function public.limpar_auditoria(integer) to authenticated;

analyze public.perfis;
select area, papel_editar from public.portal_permissoes order by area;
