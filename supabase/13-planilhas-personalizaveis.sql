-- Requer o script 11

alter table public.pf_planilhas add column if not exists config jsonb not null default '{}'::jsonb;

do $$
begin
    if not exists (select 1 from pg_constraint where conname = 'pf_planilhas_config_chk') then
        alter table public.pf_planilhas
            add constraint pf_planilhas_config_chk
            check (jsonb_typeof(config) = 'object' and length(config::text) <= 30000);
    end if;
end $$;

-- Amplia o limite de "colunas" de 100 mil para 200 mil caracteres
do $$
declare v_nome text;
begin
    for v_nome in
        select c.conname from pg_constraint c
        where c.conrelid = 'public.pf_planilhas'::regclass and c.contype = 'c'
          and pg_get_constraintdef(c.oid) like '%colunas%' and pg_get_constraintdef(c.oid) like '%100000%'
    loop
        execute format('alter table public.pf_planilhas drop constraint %I', v_nome);
    end loop;
    if not exists (select 1 from pg_constraint where conname = 'pf_planilhas_colunas_chk') then
        alter table public.pf_planilhas
            add constraint pf_planilhas_colunas_chk
            check (jsonb_typeof(colunas) = 'array' and length(colunas::text) <= 200000);
    end if;
end $$;
