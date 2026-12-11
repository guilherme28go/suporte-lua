-- Requer os scripts 4, 5 e 6
-- Se rodar o 4 novamente, rode este em seguida

do $$ begin
    if to_regprocedure('public.pode_editar(text)') is null then
        raise exception 'Rode primeiro o 6-hierarquia-papeis.sql.';
    end if;
end $$;

alter table public.portal_cards add column if not exists dados jsonb not null default '{}'::jsonb;
alter table public.portal_cards add column if not exists pai   uuid;

do $$ begin
    if not exists (select 1 from pg_constraint where conname = 'portal_cards_pai_fkey') then
        alter table public.portal_cards
            add constraint portal_cards_pai_fkey foreign key (pai) references public.portal_cards (id) on delete cascade;
    end if;
end $$;

alter table public.portal_cards drop constraint if exists portal_cards_secao_check;
alter table public.portal_cards drop constraint if exists portal_cards_grupo_check;
alter table public.portal_cards drop constraint if exists portal_cards_tipo_check;
alter table public.portal_cards drop constraint if exists portal_cards_texto_check;
alter table public.portal_cards drop constraint if exists portal_cards_secao_fmt;
alter table public.portal_cards drop constraint if exists portal_cards_grupo_fmt;
alter table public.portal_cards drop constraint if exists portal_cards_tipo_lista;
alter table public.portal_cards drop constraint if exists portal_cards_texto_max;
alter table public.portal_cards drop constraint if exists portal_cards_dados_obj;

alter table public.portal_cards add constraint portal_cards_secao_fmt  check (secao ~ '^[a-z][a-z0-9_]{1,30}$');
alter table public.portal_cards add constraint portal_cards_grupo_fmt  check (grupo ~ '^[a-z][a-z0-9_]{0,20}$');
alter table public.portal_cards add constraint portal_cards_tipo_lista check (tipo in
    ('sistema','form','slide','aviso','compartilhar','pessoa','legenda',
     'telefone','script','script_grupo','marco','cartao','texto'));
alter table public.portal_cards add constraint portal_cards_texto_max  check (texto is null or char_length(texto) <= 6000);
alter table public.portal_cards add constraint portal_cards_dados_obj  check (jsonb_typeof(dados) = 'object' and octet_length(dados::text) <= 4000);

create index if not exists idx_portal_cards_pai on public.portal_cards (pai);

revoke update on public.portal_cards from authenticated;
grant update (secao, grupo, tipo, ordem, ativo, icone, titulo, texto, estilo, itens, auth, chips, botoes, dados, pai)
    on public.portal_cards to authenticated;

create table if not exists public.portal_abas (
    chave         text primary key check (chave ~ '^[a-z][a-z0-9_]{1,30}$'),
    nativa        boolean not null default false,
    rotulo        text not null check (char_length(rotulo) between 1 and 40),
    icone         text check (icone is null or icone ~ '^[a-z0-9-]{1,40}$'),
    selo          text check (selo is null or char_length(selo) <= 12),
    ordem         integer not null default 0,
    visivel       boolean not null default true,
    papel_ver     text not null default 'publico' check (papel_ver in ('publico','agente','administrador','desenvolvedor')),
    atualizado_em timestamptz not null default now(),
    constraint portal_abas_chave_reservada check (nativa or chave not in
        ('sistemas','forms','fluxos','slides','sabre','telefones','scripts','tradutor','anotacoes',
         'feedback','gerencia','dev','avisos','compartilhamentos','futuras','cronologia','conteudo','topo','rodape'))
);

drop trigger if exists trg_portal_abas_atualizado_em on public.portal_abas;
create trigger trg_portal_abas_atualizado_em
    before update on public.portal_abas
    for each row execute function public.set_atualizado_em();

create or replace function public.portal_abas_guarda()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if auth.uid() is not null and not public.is_dev() then
        if new.papel_ver is distinct from old.papel_ver or new.chave is distinct from old.chave
           or new.nativa is distinct from old.nativa then
            raise exception 'Apenas desenvolvedores alteram quem vê a aba.';
        end if;
    end if;
    return new;
end;
$$;
revoke all on function public.portal_abas_guarda() from public, anon, authenticated;

drop trigger if exists trg_portal_abas_guarda on public.portal_abas;
create trigger trg_portal_abas_guarda
    before update on public.portal_abas
    for each row execute function public.portal_abas_guarda();

create or replace function public.portal_abas_apagar_conteudo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    delete from public.portal_cards where secao = old.chave;
    return old;
end;
$$;
revoke all on function public.portal_abas_apagar_conteudo() from public, anon, authenticated;

drop trigger if exists trg_portal_abas_apagar on public.portal_abas;
create trigger trg_portal_abas_apagar
    after delete on public.portal_abas
    for each row execute function public.portal_abas_apagar_conteudo();

create or replace function public.pode_ver_aba(p_aba text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select coalesce((select public.nivel_atual() >= public.papel_nivel(papel_ver)
                     from public.portal_abas where chave = p_aba), false);
$$;
revoke all on function public.pode_ver_aba(text) from public;
grant execute on function public.pode_ver_aba(text) to anon, authenticated;

alter table public.portal_abas enable row level security;

drop policy if exists portal_abas_select_anon on public.portal_abas;
create policy portal_abas_select_anon on public.portal_abas
    for select to anon using (visivel and public.nivel_atual() >= public.papel_nivel(papel_ver));

drop policy if exists portal_abas_select_auth on public.portal_abas;
create policy portal_abas_select_auth on public.portal_abas
    for select to authenticated using (
        (visivel and public.nivel_atual() >= public.papel_nivel(papel_ver))
        or public.pode_editar('abas') or public.is_dev());

drop policy if exists portal_abas_insert_dev on public.portal_abas;
create policy portal_abas_insert_dev on public.portal_abas
    for insert to authenticated with check (public.is_dev() and not nativa);

drop policy if exists portal_abas_update on public.portal_abas;
create policy portal_abas_update on public.portal_abas
    for update to authenticated using (public.pode_editar('abas')) with check (public.pode_editar('abas'));

drop policy if exists portal_abas_delete_dev on public.portal_abas;
create policy portal_abas_delete_dev on public.portal_abas
    for delete to authenticated using (public.is_dev() and not nativa);

revoke all on public.portal_abas from anon, authenticated;
grant select on public.portal_abas to anon, authenticated;
grant insert (chave, nativa, rotulo, icone, selo, ordem, visivel, papel_ver) on public.portal_abas to authenticated;
grant delete on public.portal_abas to authenticated;
grant update (rotulo, icone, selo, ordem, visivel, papel_ver) on public.portal_abas to authenticated;

create table if not exists public.portal_dados (
    chave         text primary key check (chave ~ '^[a-z0-9_.]{1,40}$'),
    valor         jsonb not null check (octet_length(valor::text) <= 600000),
    atualizado_em timestamptz not null default now()
);

drop trigger if exists trg_portal_dados_atualizado_em on public.portal_dados;
create trigger trg_portal_dados_atualizado_em
    before update on public.portal_dados
    for each row execute function public.set_atualizado_em();

alter table public.portal_dados enable row level security;

drop policy if exists portal_dados_select_anon on public.portal_dados;
create policy portal_dados_select_anon on public.portal_dados for select to anon using (true);
drop policy if exists portal_dados_select_auth on public.portal_dados;
create policy portal_dados_select_auth on public.portal_dados for select to authenticated using (true);

drop policy if exists portal_dados_insert on public.portal_dados;
create policy portal_dados_insert on public.portal_dados
    for insert to authenticated with check (public.pode_editar(public.area_do_dado(chave)));
drop policy if exists portal_dados_update on public.portal_dados;
create policy portal_dados_update on public.portal_dados
    for update to authenticated using (public.pode_editar(public.area_do_dado(chave)))
    with check (public.pode_editar(public.area_do_dado(chave)));
drop policy if exists portal_dados_delete on public.portal_dados;
create policy portal_dados_delete on public.portal_dados
    for delete to authenticated using (public.pode_editar(public.area_do_dado(chave)));

revoke all on public.portal_dados from anon, authenticated;
grant select on public.portal_dados to anon, authenticated;
grant insert, delete on public.portal_dados to authenticated;
grant update (chave, valor) on public.portal_dados to authenticated;

drop policy if exists portal_cards_select_anon on public.portal_cards;
create policy portal_cards_select_anon on public.portal_cards
    for select to anon using (ativo and public.pode_ver_aba(public.aba_da_secao(secao)));

drop policy if exists portal_cards_select_auth on public.portal_cards;
create policy portal_cards_select_auth on public.portal_cards
    for select to authenticated using (
        (ativo and public.pode_ver_aba(public.aba_da_secao(secao)))
        or public.pode_editar(public.area_da_secao(secao)));

drop policy if exists portal_cards_insert_admin on public.portal_cards;
create policy portal_cards_insert_admin on public.portal_cards
    for insert to authenticated with check (public.pode_editar(public.area_da_secao(secao)));

drop policy if exists portal_cards_update_admin on public.portal_cards;
create policy portal_cards_update_admin on public.portal_cards
    for update to authenticated using (public.pode_editar(public.area_da_secao(secao)))
    with check (public.pode_editar(public.area_da_secao(secao)));

drop policy if exists portal_cards_delete_admin on public.portal_cards;
create policy portal_cards_delete_admin on public.portal_cards
    for delete to authenticated using (public.pode_editar(public.area_da_secao(secao)));

drop policy if exists portal_textos_insert_admin on public.portal_textos;
create policy portal_textos_insert_admin on public.portal_textos
    for insert to authenticated with check (public.pode_editar(public.area_do_texto(chave)));

drop policy if exists portal_textos_update_admin on public.portal_textos;
create policy portal_textos_update_admin on public.portal_textos
    for update to authenticated using (public.pode_editar(public.area_do_texto(chave)))
    with check (public.pode_editar(public.area_do_texto(chave)));

drop policy if exists portal_textos_delete_admin on public.portal_textos;
create policy portal_textos_delete_admin on public.portal_textos
    for delete to authenticated using (public.pode_editar(public.area_do_texto(chave)));

insert into public.portal_abas (chave, nativa, rotulo, icone, selo, ordem, papel_ver)
select v.chave, true,
       coalesce((select valor from public.portal_textos where chave = 'aba.' || v.chave || '.rotulo'), v.rotulo),
       coalesce((select valor from public.portal_textos where chave = 'aba.' || v.chave || '.icone'),  v.icone),
       v.selo, v.ordem, v.papel_ver
from (values
    ('sistemas',  'Sistemas e Logins',      'monitor',               null,   10, 'publico'),
    ('forms',     'Formulários',            'file-text',             null,   20, 'publico'),
    ('fluxos',    'Fluxos de Atendimento',  'workflow',              null,   30, 'publico'),
    ('slides',    'Slides Oficiais',        'presentation',          null,   40, 'publico'),
    ('sabre',     'Agente Sabre',           'bot',                   'BETA', 50, 'publico'),
    ('telefones', 'Diretório de Telefones', 'phone',                 null,   60, 'publico'),
    ('scripts',   'Scripts de Atendimento', 'message-square-text',   null,   70, 'publico'),
    ('tradutor',  'Tradutor Fonético',      'languages',             null,   80, 'publico'),
    ('anotacoes', 'Anotações',              'notebook-pen',          null,   90, 'publico'),
    ('feedback',  'Feedback e Avisos',      'message-square-warning',null,  100, 'publico'),
    ('gerencia',  'Gerência',               'shield-check',          null,  110, 'publico'),
    ('dev',       'Desenvolvedor',          'terminal',              null,  120, 'desenvolvedor')
) as v(chave, rotulo, icone, selo, ordem, papel_ver)
on conflict (chave) do nothing;

insert into public.portal_textos (chave, valor) values
    ('site.titulo_pagina',   'Portal Suporte Lua | Latam Airlines'),
    ('site.marca_nome',      'Suporte Lua'),
    ('site.marca_sub',       'Hub Operacional Latam'),
    ('site.busca_placeholder','Pesquisar em toda a base de conhecimento...'),
    ('site.hero_eyebrow',    'Hub Operacional Latam'),
    ('site.hero_titulo',     'Portal Suporte Lua'),
    ('site.hero_lead',       'Sistemas, procedimentos, scripts e contatos da operação em um só lugar.'),
    ('site.relogio_mostrar', 'sim'),
    ('site.relogio_titulo',  'Operação Latam'),
    ('site.relogio1_rotulo', 'Brasília'),
    ('site.relogio1_fuso',   'America/Sao_Paulo'),
    ('site.relogio2_rotulo', 'Tulsa'),
    ('site.relogio2_fuso',   'America/Chicago'),
    ('site.rodape_1',        'Hub Operacional Suporte Lua'),
    ('site.rodape_2',        'Latam Airlines Group © 2024'),
    ('site.rodape_3',        'Uso Interno Restrito'),
    ('site.manut_modo',      'auto'),
    ('site.manut_dias',      'sex'),
    ('site.manut_faixas',    ''),
    ('site.manut_titulo',    'O sistema está em atualização.'),
    ('site.manut_texto',     'A qualquer momento pode haver uma intermitência. Caso o sistema caia, aguarde 5 minutos e recarregue a página.'),
    ('site.aviso_ativo',     'nao'),
    ('site.aviso_tom',       'info'),
    ('site.aviso_icone',     'megaphone'),
    ('site.aviso_titulo',    ''),
    ('site.aviso_texto',     ''),
    ('telefones.eyebrow',    'Diretório de Telefones'),
    ('telefones.titulo',     'Diretório de Contatos e SACs'),
    ('telefones.substantivo','contatos'),
    ('scripts.eyebrow',      'Scripts de Atendimento'),
    ('scripts.titulo',       'Scripts Oficiais para Chat/Zendesk'),
    ('scripts.substantivo',  'scripts'),
    ('fluxos.eyebrow',       'Fluxos de Atendimento'),
    ('fluxos.titulo',        'Resolver ou transferir? Encontre pela sua SAG'),
    ('fluxos.substantivo',   'tratativas'),
    ('sabre.eyebrow',        'Agente Sabre'),
    ('sabre.titulo',         'Agente Sabre · Histórico de Reservas'),
    ('tradutor.eyebrow',     'Tradutor Fonético'),
    ('tradutor.titulo',      'Tradutor - Alfabeto Fonético (NATO)'),
    ('anotacoes.eyebrow',    'Painel de Anotações'),
    ('anotacoes.titulo',     'Anote durante o atendimento sem perder nada'),
    ('futuras.titulo',       'Atualizações Futuras'),
    ('futuras.icone',        'rocket'),
    ('cronologia.titulo',    'Cronologia do Site'),
    ('cronologia.icone',     'history'),
    ('transparencia.rotulo', 'Transparência'),
    ('transparencia.icone',  'eye'),
    ('transparencia.titulo', 'Portal de Transparência'),
    ('gerencia.titulo',      'Painel de Gerência')
on conflict (chave) do nothing;

drop trigger if exists trg_portal_abas_auditar on public.portal_abas;
create trigger trg_portal_abas_auditar
    after insert or update or delete on public.portal_abas
    for each row execute function public.auditar();

drop trigger if exists trg_portal_dados_auditar on public.portal_dados;
create trigger trg_portal_dados_auditar
    after insert or update or delete on public.portal_dados
    for each row execute function public.auditar();
