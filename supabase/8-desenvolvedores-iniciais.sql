-- Requer 6-hierarquia-papeis.sql

do $$ begin
    if to_regclass('public.devs_bps') is null then
        raise exception 'Rode primeiro o 6-hierarquia-papeis.sql (a tabela public.devs_bps nao existe).';
    end if;
end $$;

-- EDITE: BPs dos desenvolvedores
insert into public.devs_bps (bp, observacao) values
    ('4853482', 'Desenvolvedor principal')
on conflict (bp) do nothing;

update public.perfis
   set role = 'desenvolvedor'
 where bp in (select bp from public.devs_bps)
   and role <> 'desenvolvedor';

select bp, nome, role from public.perfis where role = 'desenvolvedor' order by bp;

-- Para rebaixar um desenvolvedor a agente (nesta ordem):
-- delete from public.devs_bps   where bp = '123456';
-- delete from public.admins_bps where bp = '123456';
-- update public.perfis set role = 'agente' where bp = '123456';
