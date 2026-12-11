-- Requer os scripts 6, 9 e 10

create or replace function public.pf_nivel_req(p text)
returns integer language sql immutable
as $$ select case p when 'publico' then 0 when 'agente' then 1 when 'administrador' then 2 else 3 end; $$;
grant execute on function public.pf_nivel_req(text) to anon, authenticated;

-- Formulários
create table if not exists public.pf_formularios (
    id             uuid primary key default gen_random_uuid(),
    slug           text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,58}$'),
    titulo         text not null check (length(titulo) between 1 and 150),
    descricao      text not null default '' check (length(descricao) <= 1500),
    definicao      jsonb not null check (jsonb_typeof(definicao) = 'object' and length(definicao::text) <= 200000),
    publico        boolean not null default false,
    ativo          boolean not null default true,
    papel_ver      text not null default 'administrador' check (papel_ver in ('administrador','desenvolvedor')),
    msg_sucesso    text not null default 'Resposta enviada! Obrigado.' check (length(msg_sucesso) <= 600),
    ordem          integer not null default 100,
    criado_em      timestamptz not null default now(),
    atualizado_em  timestamptz not null default now(),
    atualizado_por text
);

create table if not exists public.pf_respostas (
    id             uuid primary key default gen_random_uuid(),
    form_id        uuid not null references public.pf_formularios(id) on delete cascade,
    dados          jsonb not null,
    rotulos        jsonb not null default '{}'::jsonb,
    user_id        uuid,
    bp             text,
    nome           text,
    papel          text,
    status         text not null default 'nova' check (status in ('nova','em_analise','concluida','bloqueada','descartada')),
    nota           text not null default '' check (length(nota) <= 3000),
    atribuido_a    text not null default '' check (length(atribuido_a) <= 120),
    criado_em      timestamptz not null default now(),
    atualizado_em  timestamptz not null default now(),
    atualizado_por text
);
create index if not exists idx_pf_respostas_form on public.pf_respostas (form_id, criado_em desc);

create table if not exists public.pf_anexos (
    id           uuid primary key default gen_random_uuid(),
    resposta_id  uuid not null references public.pf_respostas(id) on delete cascade,
    campo        text not null default '',
    nome         text not null check (length(nome) <= 200),
    tipo         text not null default '' check (length(tipo) <= 120),
    tamanho      integer not null default 0,
    conteudo     text not null,
    criado_em    timestamptz not null default now()
);
create index if not exists idx_pf_anexos_resp on public.pf_anexos (resposta_id);

-- Planilhas
create table if not exists public.pf_planilhas (
    id             uuid primary key default gen_random_uuid(),
    slug           text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,58}$'),
    nome           text not null check (length(nome) between 1 and 150),
    descricao      text not null default '' check (length(descricao) <= 1500),
    colunas        jsonb not null default '[]'::jsonb check (jsonb_typeof(colunas) = 'array' and length(colunas::text) <= 100000),
    papel_ver      text not null default 'administrador' check (papel_ver in ('publico','agente','administrador','desenvolvedor')),
    papel_editar   text not null default 'desenvolvedor' check (papel_editar in ('administrador','desenvolvedor')),
    ordem          integer not null default 100,
    criado_em      timestamptz not null default now(),
    atualizado_em  timestamptz not null default now(),
    atualizado_por text
);

create table if not exists public.pf_planilha_linhas (
    id             uuid primary key default gen_random_uuid(),
    planilha_id    uuid not null references public.pf_planilhas(id) on delete cascade,
    dados          jsonb not null default '{}'::jsonb check (jsonb_typeof(dados) = 'object' and length(dados::text) <= 20000),
    ordem          numeric not null default 0,
    criado_em      timestamptz not null default now(),
    atualizado_em  timestamptz not null default now(),
    atualizado_por text
);
create index if not exists idx_pf_linhas_planilha on public.pf_planilha_linhas (planilha_id, ordem);

-- Visões (gráficos e filtros salvos)
create table if not exists public.pf_visoes (
    id          uuid primary key default gen_random_uuid(),
    escopo      text not null check (escopo in ('form','planilha')),
    ref_id      uuid not null,
    nome        text not null check (length(nome) between 1 and 120),
    config      jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object' and length(config::text) <= 20000),
    ordem       integer not null default 100,
    criado_por  text,
    criado_em   timestamptz not null default now()
);
create index if not exists idx_pf_visoes_ref on public.pf_visoes (escopo, ref_id, ordem);

-- Permissões
create or replace function public.pf_pode_ver_form(p_form uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select public.nivel_atual() >= greatest(2, public.pf_nivel_req((select papel_ver from public.pf_formularios where id = p_form))); $$;

create or replace function public.pf_pode_ver_resposta(p_resp uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select public.pf_pode_ver_form(r.form_id) from public.pf_respostas r where r.id = p_resp), false); $$;

create or replace function public.pf_planilha_visivel(p_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.pf_planilhas s where s.id = p_id and public.nivel_atual() >= public.pf_nivel_req(s.papel_ver)); $$;

create or replace function public.pf_planilha_editavel(p_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.pf_planilhas s where s.id = p_id and public.nivel_atual() >= greatest(2, public.pf_nivel_req(s.papel_editar))); $$;

create or replace function public.pf_escopo_ver(p_escopo text, p_ref uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select case p_escopo when 'form' then public.pf_pode_ver_form(p_ref) when 'planilha' then public.pf_planilha_visivel(p_ref) else false end; $$;

create or replace function public.pf_escopo_editar(p_escopo text, p_ref uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select case p_escopo when 'form' then public.pf_pode_ver_form(p_ref) when 'planilha' then (public.pf_planilha_visivel(p_ref) and public.nivel_atual() >= 2) else false end; $$;

revoke all on function public.pf_pode_ver_form(uuid), public.pf_pode_ver_resposta(uuid), public.pf_planilha_visivel(uuid), public.pf_planilha_editavel(uuid), public.pf_escopo_ver(text, uuid), public.pf_escopo_editar(text, uuid) from public;
grant execute on function public.pf_pode_ver_form(uuid), public.pf_pode_ver_resposta(uuid), public.pf_planilha_visivel(uuid), public.pf_planilha_editavel(uuid), public.pf_escopo_ver(text, uuid), public.pf_escopo_editar(text, uuid) to anon, authenticated;

-- Carimbos de alteração
create or replace function public.pf_carimbar()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
    new.atualizado_em := now();
    new.atualizado_por := coalesce((select p.bp from public.perfis p where p.id = auth.uid()), 'sql');
    return new;
end;
$$;
revoke all on function public.pf_carimbar() from public, anon, authenticated;

drop trigger if exists trg_pf_formularios_carimbo on public.pf_formularios;
create trigger trg_pf_formularios_carimbo before insert or update on public.pf_formularios for each row execute function public.pf_carimbar();
drop trigger if exists trg_pf_planilhas_carimbo on public.pf_planilhas;
create trigger trg_pf_planilhas_carimbo before insert or update on public.pf_planilhas for each row execute function public.pf_carimbar();
drop trigger if exists trg_pf_linhas_carimbo on public.pf_planilha_linhas;
create trigger trg_pf_linhas_carimbo before insert or update on public.pf_planilha_linhas for each row execute function public.pf_carimbar();
drop trigger if exists trg_pf_respostas_carimbo on public.pf_respostas;
create trigger trg_pf_respostas_carimbo before update on public.pf_respostas for each row execute function public.pf_carimbar();

-- Histórico resumido (sem o conteúdo das respostas e linhas)
create or replace function public.auditar_pf()
returns trigger language plpgsql security definer set search_path = public
as $$
declare v_bp text; v_papel text; v_antes jsonb; v_depois jsonb; v_ref jsonb;
begin
    select p.bp, p.role into v_bp, v_papel from public.perfis p where p.id = auth.uid();
    if tg_table_name = 'pf_formularios' then
        if tg_op <> 'INSERT' then v_antes := jsonb_build_object('id', old.id, 'slug', old.slug, 'titulo', old.titulo, 'ativo', old.ativo, 'publico', old.publico); end if;
        if tg_op <> 'DELETE' then v_depois := jsonb_build_object('id', new.id, 'slug', new.slug, 'titulo', new.titulo, 'ativo', new.ativo, 'publico', new.publico); end if;
    elsif tg_table_name = 'pf_planilhas' then
        if tg_op <> 'INSERT' then v_antes := jsonb_build_object('id', old.id, 'slug', old.slug, 'nome', old.nome, 'papel_ver', old.papel_ver, 'papel_editar', old.papel_editar); end if;
        if tg_op <> 'DELETE' then v_depois := jsonb_build_object('id', new.id, 'slug', new.slug, 'nome', new.nome, 'papel_ver', new.papel_ver, 'papel_editar', new.papel_editar); end if;
    elsif tg_table_name = 'pf_respostas' then
        if tg_op = 'UPDATE' and (old.status, old.nota, old.atribuido_a) is not distinct from (new.status, new.nota, new.atribuido_a) then return null; end if;
        if tg_op <> 'INSERT' then v_antes := jsonb_build_object('id', old.id, 'status', old.status, 'atribuido_a', old.atribuido_a); end if;
        if tg_op <> 'DELETE' then v_depois := jsonb_build_object('id', new.id, 'status', new.status, 'atribuido_a', new.atribuido_a); end if;
    else
        return null;
    end if;
    v_ref := coalesce(v_depois, v_antes);
    insert into public.portal_auditoria (bp, papel, tabela, acao, registro, antes, depois)
    values (coalesce(v_bp, 'sql'), v_papel, tg_table_name, tg_op, v_ref->>'id', v_antes, v_depois);
    return null;
end;
$$;
revoke all on function public.auditar_pf() from public, anon, authenticated;

drop trigger if exists trg_pf_formularios_auditar on public.pf_formularios;
create trigger trg_pf_formularios_auditar after insert or update or delete on public.pf_formularios for each row execute function public.auditar_pf();
drop trigger if exists trg_pf_planilhas_auditar on public.pf_planilhas;
create trigger trg_pf_planilhas_auditar after insert or update or delete on public.pf_planilhas for each row execute function public.auditar_pf();
drop trigger if exists trg_pf_respostas_auditar on public.pf_respostas;
create trigger trg_pf_respostas_auditar after update or delete on public.pf_respostas for each row execute function public.auditar_pf();

-- Envio de respostas (única forma de criar uma resposta)
create or replace function public.pf_enviar(p_slug text, p_dados jsonb, p_rotulos jsonb default '{}'::jsonb, p_anexos jsonb default '[]'::jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
    f public.pf_formularios%rowtype;
    v_id uuid := gen_random_uuid();
    v_uid uuid := auth.uid();
    v_bp text; v_nome text; v_papel text;
    a jsonb; v_total integer := 0; v_tam integer; v_recentes integer;
begin
    select * into f from public.pf_formularios where slug = p_slug and ativo;
    if not found then raise exception 'Formulário indisponível.' using errcode = '22023'; end if;
    if v_uid is null and not f.publico then raise exception 'Entre no portal para responder este formulário.' using errcode = '42501'; end if;
    if p_dados is null or jsonb_typeof(p_dados) <> 'object' or p_dados = '{}'::jsonb then raise exception 'Preencha o formulário.' using errcode = '22023'; end if;
    if length(p_dados::text) > 400000 then raise exception 'A resposta é grande demais.' using errcode = '22023'; end if;
    if jsonb_typeof(coalesce(p_rotulos, '{}'::jsonb)) <> 'object' or length(coalesce(p_rotulos, '{}'::jsonb)::text) > 20000 then raise exception 'Rótulos inválidos.' using errcode = '22023'; end if;
    if jsonb_typeof(coalesce(p_anexos, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_anexos, '[]'::jsonb)) > 5 then raise exception 'No máximo 5 anexos.' using errcode = '22023'; end if;

    -- Limite por hora: 20 por usuário ou 60 anônimos por formulário
    if v_uid is not null then
        select count(*) into v_recentes from public.pf_respostas where form_id = f.id and user_id = v_uid and criado_em > now() - interval '1 hour';
        if v_recentes >= 20 then raise exception 'Muitos envios seguidos. Tente de novo mais tarde.' using errcode = '53400'; end if;
        select p.bp, p.nome, p.role into v_bp, v_nome, v_papel from public.perfis p where p.id = v_uid;
    else
        select count(*) into v_recentes from public.pf_respostas where form_id = f.id and user_id is null and criado_em > now() - interval '1 hour';
        if v_recentes >= 60 then raise exception 'Muitos envios seguidos. Tente de novo mais tarde.' using errcode = '53400'; end if;
    end if;

    insert into public.pf_respostas (id, form_id, dados, rotulos, user_id, bp, nome, papel)
    values (v_id, f.id, p_dados, coalesce(p_rotulos, '{}'::jsonb), v_uid, v_bp, v_nome, v_papel);

    for a in select * from jsonb_array_elements(coalesce(p_anexos, '[]'::jsonb)) loop
        v_tam := length(coalesce(a->>'conteudo', ''));
        v_total := v_total + v_tam;
        if v_tam = 0 or v_tam > 4200000 or v_total > 9000000 then raise exception 'Anexo grande demais (máximo 3 MB por arquivo).' using errcode = '22023'; end if;
        insert into public.pf_anexos (resposta_id, campo, nome, tipo, tamanho, conteudo)
        values (v_id, left(coalesce(a->>'campo', ''), 60), left(coalesce(a->>'nome', 'arquivo'), 200), left(coalesce(a->>'tipo', ''), 120), coalesce((a->>'tamanho')::integer, 0), a->>'conteudo');
    end loop;
    return v_id;
end;
$$;
revoke all on function public.pf_enviar(text, jsonb, jsonb, jsonb) from public;
grant execute on function public.pf_enviar(text, jsonb, jsonb, jsonb) to anon, authenticated;

-- RLS
alter table public.pf_formularios enable row level security;
alter table public.pf_respostas enable row level security;
alter table public.pf_anexos enable row level security;
alter table public.pf_planilhas enable row level security;
alter table public.pf_planilha_linhas enable row level security;
alter table public.pf_visoes enable row level security;

drop policy if exists pf_formularios_select_anon on public.pf_formularios;
create policy pf_formularios_select_anon on public.pf_formularios for select to anon using (ativo and publico);
drop policy if exists pf_formularios_select_auth on public.pf_formularios;
create policy pf_formularios_select_auth on public.pf_formularios for select to authenticated using (ativo or public.is_dev());
drop policy if exists pf_formularios_ins on public.pf_formularios;
create policy pf_formularios_ins on public.pf_formularios for insert to authenticated with check (public.is_dev());
drop policy if exists pf_formularios_upd on public.pf_formularios;
create policy pf_formularios_upd on public.pf_formularios for update to authenticated using (public.is_dev()) with check (public.is_dev());
drop policy if exists pf_formularios_del on public.pf_formularios;
create policy pf_formularios_del on public.pf_formularios for delete to authenticated using (public.is_dev());

drop policy if exists pf_respostas_sel on public.pf_respostas;
create policy pf_respostas_sel on public.pf_respostas for select to authenticated using (user_id = auth.uid() or public.pf_pode_ver_form(form_id));
drop policy if exists pf_respostas_upd on public.pf_respostas;
create policy pf_respostas_upd on public.pf_respostas for update to authenticated using (public.pf_pode_ver_form(form_id)) with check (public.pf_pode_ver_form(form_id));
drop policy if exists pf_respostas_del on public.pf_respostas;
create policy pf_respostas_del on public.pf_respostas for delete to authenticated using (public.is_dev());

drop policy if exists pf_anexos_sel on public.pf_anexos;
create policy pf_anexos_sel on public.pf_anexos for select to authenticated using (public.pf_pode_ver_resposta(resposta_id));
drop policy if exists pf_anexos_del on public.pf_anexos;
create policy pf_anexos_del on public.pf_anexos for delete to authenticated using (public.is_dev());

drop policy if exists pf_planilhas_select_anon on public.pf_planilhas;
create policy pf_planilhas_select_anon on public.pf_planilhas for select to anon using (papel_ver = 'publico');
drop policy if exists pf_planilhas_select_auth on public.pf_planilhas;
create policy pf_planilhas_select_auth on public.pf_planilhas for select to authenticated using (public.nivel_atual() >= public.pf_nivel_req(papel_ver));
drop policy if exists pf_planilhas_ins on public.pf_planilhas;
create policy pf_planilhas_ins on public.pf_planilhas for insert to authenticated with check (public.is_dev());
drop policy if exists pf_planilhas_upd on public.pf_planilhas;
create policy pf_planilhas_upd on public.pf_planilhas for update to authenticated using (public.is_dev()) with check (public.is_dev());
drop policy if exists pf_planilhas_del on public.pf_planilhas;
create policy pf_planilhas_del on public.pf_planilhas for delete to authenticated using (public.is_dev());

drop policy if exists pf_linhas_select_anon on public.pf_planilha_linhas;
create policy pf_linhas_select_anon on public.pf_planilha_linhas for select to anon using (public.pf_planilha_visivel(planilha_id));
drop policy if exists pf_linhas_select_auth on public.pf_planilha_linhas;
create policy pf_linhas_select_auth on public.pf_planilha_linhas for select to authenticated using (public.pf_planilha_visivel(planilha_id));
drop policy if exists pf_linhas_ins on public.pf_planilha_linhas;
create policy pf_linhas_ins on public.pf_planilha_linhas for insert to authenticated with check (public.pf_planilha_editavel(planilha_id));
drop policy if exists pf_linhas_upd on public.pf_planilha_linhas;
create policy pf_linhas_upd on public.pf_planilha_linhas for update to authenticated using (public.pf_planilha_editavel(planilha_id)) with check (public.pf_planilha_editavel(planilha_id));
drop policy if exists pf_linhas_del on public.pf_planilha_linhas;
create policy pf_linhas_del on public.pf_planilha_linhas for delete to authenticated using (public.pf_planilha_editavel(planilha_id));

drop policy if exists pf_visoes_select_anon on public.pf_visoes;
create policy pf_visoes_select_anon on public.pf_visoes for select to anon using (public.pf_escopo_ver(escopo, ref_id));
drop policy if exists pf_visoes_select_auth on public.pf_visoes;
create policy pf_visoes_select_auth on public.pf_visoes for select to authenticated using (public.pf_escopo_ver(escopo, ref_id));
drop policy if exists pf_visoes_ins on public.pf_visoes;
create policy pf_visoes_ins on public.pf_visoes for insert to authenticated with check (public.pf_escopo_editar(escopo, ref_id));
drop policy if exists pf_visoes_upd on public.pf_visoes;
create policy pf_visoes_upd on public.pf_visoes for update to authenticated using (public.pf_escopo_editar(escopo, ref_id)) with check (public.pf_escopo_editar(escopo, ref_id));
drop policy if exists pf_visoes_del on public.pf_visoes;
create policy pf_visoes_del on public.pf_visoes for delete to authenticated using (public.pf_escopo_editar(escopo, ref_id));

revoke all on public.pf_formularios, public.pf_respostas, public.pf_anexos, public.pf_planilhas, public.pf_planilha_linhas, public.pf_visoes from anon, authenticated;
grant select on public.pf_formularios, public.pf_planilhas, public.pf_planilha_linhas, public.pf_visoes to anon;
grant select, insert, update, delete on public.pf_formularios, public.pf_planilhas, public.pf_planilha_linhas, public.pf_visoes to authenticated;
grant select, delete on public.pf_respostas, public.pf_anexos to authenticated;
grant update (status, nota, atribuido_a) on public.pf_respostas to authenticated;
