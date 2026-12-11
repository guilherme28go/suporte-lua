-- Requer os scripts 11 e 13
-- Se rodar o 11 novamente, rode este em seguida

insert into storage.buckets (id, name, public, file_size_limit)
values ('spl-arquivos', 'spl-arquivos', false, 3145728)
on conflict (id) do update set public = false, file_size_limit = 3145728;

alter table public.pf_anexos add column if not exists caminho text;
alter table public.pf_anexos alter column conteudo drop not null;
alter table public.pf_anexos drop constraint if exists pf_anexos_origem_chk;
alter table public.pf_anexos add constraint pf_anexos_origem_chk check (caminho is not null or conteudo is not null);
alter table public.pf_anexos drop constraint if exists pf_anexos_caminho_chk;
alter table public.pf_anexos add constraint pf_anexos_caminho_chk check (caminho is null or caminho ~ '^anexos/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,160}$');
create unique index if not exists uq_pf_anexos_caminho on public.pf_anexos (caminho) where caminho is not null;

-- Update usado na migração dos anexos antigos (base64)
drop policy if exists pf_anexos_upd on public.pf_anexos;
create policy pf_anexos_upd on public.pf_anexos for update to authenticated using (public.is_dev()) with check (public.is_dev());
grant update (caminho, conteudo) on public.pf_anexos to authenticated;

-- Sem policy de update no bucket: arquivos não podem ser sobrescritos
drop policy if exists spl_arquivos_ins on storage.objects;
create policy spl_arquivos_ins on storage.objects for insert to anon, authenticated
    with check (bucket_id = 'spl-arquivos' and name ~ '^anexos/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,160}$');

drop policy if exists spl_arquivos_sel on storage.objects;
create policy spl_arquivos_sel on storage.objects for select to authenticated
    using (bucket_id = 'spl-arquivos' and exists (select 1 from public.pf_anexos a where a.caminho = storage.objects.name and public.pf_pode_ver_resposta(a.resposta_id)));

drop policy if exists spl_arquivos_del on storage.objects;
create policy spl_arquivos_del on storage.objects for delete to authenticated
    using (bucket_id = 'spl-arquivos' and public.is_dev());

create or replace function public.pf_enviar(p_slug text, p_dados jsonb, p_rotulos jsonb default '{}'::jsonb, p_anexos jsonb default '[]'::jsonb)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
    f public.pf_formularios%rowtype;
    v_id uuid := gen_random_uuid();
    v_uid uuid := auth.uid();
    v_bp text; v_nome text; v_papel text;
    a jsonb; v_total bigint := 0; v_tam bigint; v_recentes integer; v_cam text;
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
        v_cam := a->>'caminho';
        if v_cam is null or v_cam !~ '^anexos/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,160}$' then raise exception 'Anexo inválido. Envie o arquivo de novo.' using errcode = '22023'; end if;
        select coalesce((o.metadata->>'size')::bigint, 0) into v_tam from storage.objects o where o.bucket_id = 'spl-arquivos' and o.name = v_cam;
        if not found then raise exception 'Anexo não encontrado no bucket. Envie o arquivo de novo.' using errcode = '22023'; end if;
        v_total := v_total + v_tam;
        if v_tam > 3145728 or v_total > 6291456 then raise exception 'Anexo grande demais (máximo 3 MB por arquivo).' using errcode = '22023'; end if;
        if exists (select 1 from public.pf_anexos x where x.caminho = v_cam) then raise exception 'Esse anexo já foi usado em outra resposta.' using errcode = '22023'; end if;
        insert into public.pf_anexos (resposta_id, campo, nome, tipo, tamanho, caminho)
        values (v_id, left(coalesce(a->>'campo', ''), 60), left(coalesce(a->>'nome', 'arquivo'), 200), left(coalesce(a->>'tipo', ''), 120), v_tam::integer, v_cam);
    end loop;
    return v_id;
end;
$$;
revoke all on function public.pf_enviar(text, jsonb, jsonb, jsonb) from public;
grant execute on function public.pf_enviar(text, jsonb, jsonb, jsonb) to anon, authenticated;
