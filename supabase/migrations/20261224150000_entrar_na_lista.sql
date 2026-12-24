-- Entrada na lista de espera com a chave pública, sem precisar da chave secreta no site.
-- A função só insere um e-mail: não lê a lista, não apaga e não revela se o e-mail já estava nela.
-- A tabela continua fechada para anon e authenticated.
create function public.entrar_na_lista(p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if char_length(v_email) > 254 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception 'e-mail inválido' using errcode = '22023';
  end if;
  insert into public.lista_de_espera (email) values (v_email) on conflict (email) do nothing;
end;
$$;

revoke all on function public.entrar_na_lista(text) from public, authenticated;
grant execute on function public.entrar_na_lista(text) to anon;
