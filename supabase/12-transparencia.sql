-- Requer os scripts 6 e 7
-- Se rodar o 6 novamente, rode este em seguida

create or replace function public.area_do_dado(p_chave text)
returns text language sql immutable as $$
    select case when p_chave in ('tema', 'fluxos', 'transparencia') then p_chave else 'site' end;
$$;

insert into public.portal_permissoes (area, papel_editar, descricao)
values ('transparencia', 'desenvolvedor', 'Portal da Transparência')
on conflict (area) do nothing;
