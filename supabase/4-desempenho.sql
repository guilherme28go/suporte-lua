-- Requer os scripts 1, 2 e 3

do $$
declare
    v_col text;
begin
    if to_regclass('public.gerencia_itens') is null then
        raise notice 'Tabela gerencia_itens não existe: nada a indexar.';
        return;
    end if;

    select column_name into v_col
    from information_schema.columns
    where table_schema = 'public' and table_name = 'gerencia_itens'
      and column_name in ('user_id', 'perfil_id', 'admin_id', 'owner_id', 'criado_por', 'dono_id')
    order by array_position(array['user_id','perfil_id','admin_id','owner_id','criado_por','dono_id'], column_name::text)
    limit 1;

    if v_col is null then
        create index if not exists gerencia_itens_ordem_idx
            on public.gerencia_itens (ativo, ordem, titulo);
        raise notice 'Índice criado sem coluna de dono (não encontrada).';
    else
        execute format(
            'create index if not exists gerencia_itens_dono_ordem_idx on public.gerencia_itens (%I, ativo, ordem, titulo)',
            v_col);
        raise notice 'Índice criado usando a coluna de dono: %', v_col;
    end if;
end $$;

analyze public.perfis;

do $$ begin
    if to_regclass('public.gerencia_itens') is not null then
        execute 'analyze public.gerencia_itens';
    end if;
end $$;

-- Policies que reavaliam auth.uid() a cada linha
select schemaname, tablename, policyname
from pg_policies
where schemaname = 'public'
  and (coalesce(qual, '') ~* 'auth\.uid\(\)' and coalesce(qual, '') !~* 'select auth\.uid\(\)'
       or coalesce(with_check, '') ~* 'auth\.uid\(\)' and coalesce(with_check, '') !~* 'select auth\.uid\(\)');
