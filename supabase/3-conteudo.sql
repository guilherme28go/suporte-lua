-- Requer 1-agentes.sql e 2-administradores.sql

do $$ begin
    if to_regclass('public.perfis') is null then
        raise exception 'Rode primeiro o 1-agentes.sql (a tabela public.perfis nao existe).';
    end if;
    if to_regprocedure('public.is_admin()') is null then
        raise exception 'Rode primeiro o 2-administradores.sql (a funcao public.is_admin() nao existe).';
    end if;
end $$;

create table if not exists public.portal_cards (
    id            uuid primary key default gen_random_uuid(),
    secao         text not null check (secao in ('sistemas','forms','slides','avisos','compartilhamentos')),
    grupo         text not null default 'cards' check (grupo in ('cards','legenda','cta','pessoas')),
    tipo          text not null check (tipo in ('sistema','form','slide','aviso','compartilhar','pessoa','legenda')),
    ordem         integer not null default 0,
    ativo         boolean not null default true,
    icone         text check (icone is null or icone ~ '^[a-z0-9-]{1,40}$'),
    titulo        text check (titulo is null or char_length(titulo) <= 200),
    texto         text check (texto  is null or char_length(texto)  <= 1500),
    estilo        text check (estilo is null or estilo ~ '^[a-z0-9-]{1,20}$'),
    itens         jsonb not null default '[]'::jsonb check (jsonb_typeof(itens)  = 'array' and octet_length(itens::text)  <= 6000),
    auth          jsonb not null default '[]'::jsonb check (jsonb_typeof(auth)   = 'array' and octet_length(auth::text)   <= 500),
    chips         jsonb not null default '[]'::jsonb check (jsonb_typeof(chips)  = 'array' and octet_length(chips::text)  <= 4000),
    botoes        jsonb not null default '[]'::jsonb check (jsonb_typeof(botoes) = 'array' and octet_length(botoes::text) <= 8000),
    criado_em     timestamptz not null default now(),
    atualizado_em timestamptz not null default now()
);

create index if not exists idx_portal_cards_secao on public.portal_cards (secao, grupo, ordem);

drop trigger if exists trg_portal_cards_atualizado_em on public.portal_cards;
create trigger trg_portal_cards_atualizado_em
    before update on public.portal_cards
    for each row execute function public.set_atualizado_em();

create table if not exists public.portal_textos (
    chave         text primary key check (chave ~ '^[a-z0-9_.]{1,60}$'),
    valor         text not null check (char_length(valor) <= 500),
    atualizado_em timestamptz not null default now()
);

drop trigger if exists trg_portal_textos_atualizado_em on public.portal_textos;
create trigger trg_portal_textos_atualizado_em
    before update on public.portal_textos
    for each row execute function public.set_atualizado_em();

alter table public.portal_cards  enable row level security;
alter table public.portal_textos enable row level security;

-- Policies separadas: anon não pode executar is_admin()
drop policy if exists portal_cards_select_anon  on public.portal_cards;
create policy portal_cards_select_anon on public.portal_cards
    for select to anon using (ativo);

drop policy if exists portal_cards_select_auth on public.portal_cards;
create policy portal_cards_select_auth on public.portal_cards
    for select to authenticated using (ativo or public.is_admin());

drop policy if exists portal_cards_insert_admin on public.portal_cards;
create policy portal_cards_insert_admin on public.portal_cards
    for insert to authenticated with check (public.is_admin());

drop policy if exists portal_cards_update_admin on public.portal_cards;
create policy portal_cards_update_admin on public.portal_cards
    for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists portal_cards_delete_admin on public.portal_cards;
create policy portal_cards_delete_admin on public.portal_cards
    for delete to authenticated using (public.is_admin());

drop policy if exists portal_textos_select_anon on public.portal_textos;
create policy portal_textos_select_anon on public.portal_textos
    for select to anon using (true);

drop policy if exists portal_textos_select_auth on public.portal_textos;
create policy portal_textos_select_auth on public.portal_textos
    for select to authenticated using (true);

drop policy if exists portal_textos_insert_admin on public.portal_textos;
create policy portal_textos_insert_admin on public.portal_textos
    for insert to authenticated with check (public.is_admin());

drop policy if exists portal_textos_update_admin on public.portal_textos;
create policy portal_textos_update_admin on public.portal_textos
    for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists portal_textos_delete_admin on public.portal_textos;
create policy portal_textos_delete_admin on public.portal_textos
    for delete to authenticated using (public.is_admin());

revoke all on public.portal_cards  from anon, authenticated;
revoke all on public.portal_textos from anon, authenticated;

grant select on public.portal_cards  to anon, authenticated;
grant select on public.portal_textos to anon, authenticated;

grant insert, delete on public.portal_cards to authenticated;
grant update (secao, grupo, tipo, ordem, ativo, icone, titulo, texto, estilo, itens, auth, chips, botoes)
    on public.portal_cards to authenticated;

grant insert, delete on public.portal_textos to authenticated;
-- chave incluída por causa do upsert do painel
grant update (chave, valor) on public.portal_textos to authenticated;

insert into public.portal_textos (chave, valor) values
    ('aba.sistemas.rotulo', 'Sistemas e Logins'),
    ('aba.sistemas.icone', 'monitor'),
    ('aba.forms.rotulo', 'Formulários'),
    ('aba.forms.icone', 'file-text'),
    ('aba.slides.rotulo', 'Slides Oficiais'),
    ('aba.slides.icone', 'presentation'),
    ('aba.feedback.rotulo', 'Feedback e Avisos'),
    ('aba.feedback.icone', 'message-square-warning'),
    ('sistemas.eyebrow', 'Sistemas e Logins'),
    ('sistemas.titulo', 'Sistemas e Plataformas Operacionais'),
    ('sistemas.substantivo', 'sistemas'),
    ('forms.eyebrow', 'Formulários'),
    ('forms.titulo', 'Formulários de Atendimento'),
    ('forms.substantivo', 'formulários'),
    ('slides.eyebrow', 'Slides Oficiais'),
    ('slides.titulo', 'Slides Oficiais (Suporte Lua)'),
    ('slides.substantivo', 'slides'),
    ('sistemas.legenda_titulo', 'Como entrar nos sistemas'),
    ('sistemas.legenda_icone', 'info'),
    ('sistemas.como_entrar', 'Como entrar'),
    ('feedback.eyebrow', 'Feedback e Avisos'),
    ('feedback.titulo', 'Mural de Avisos e Feedback'),
    ('avisos.titulo', 'Avisos Atuais'),
    ('avisos.icone', 'megaphone'),
    ('compartilhamentos.titulo', 'Compartilhamentos'),
    ('compartilhamentos.icone', 'handshake'),
    ('compartilhamentos.nota', 'Tem uma ideia? Compartilhe pelo formulário e inspire outras pessoas!')
on conflict (chave) do nothing;
