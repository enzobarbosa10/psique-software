-- Lista de espera com teto: no máximo 100 pedidos por hora, somando todo mundo.
-- Conta pedidos, e não e-mails novos: assim e-mail repetido gasta o teto igual e a resposta
-- nunca revela quem já estava na lista. Uma linha só, sem e-mail nem IP.
create table public.lista_de_espera_ritmo (
  unica boolean primary key default true check (unica),
  hora timestamptz not null,
  pedidos integer not null
);
alter table public.lista_de_espera_ritmo enable row level security;
revoke all on public.lista_de_espera_ritmo from public, anon, authenticated, service_role;

create or replace function public.entrar_na_lista(p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if char_length(v_email) > 254 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception 'e-mail inválido' using errcode = '22023';
  end if;

  -- Contar e conferir no mesmo comando: pedidos simultâneos esperam a vez nesta linha
  insert into public.lista_de_espera_ritmo as r (hora, pedidos)
  values (date_trunc('hour', now()), 1)
  on conflict (unica) do update
    set hora = excluded.hora,
        pedidos = case when r.hora = excluded.hora then r.pedidos + 1 else 1 end
    where r.hora <> excluded.hora or r.pedidos < 100;
  if not found then
    -- PT429: a API do Supabase devolve HTTP 429 (muitos pedidos)
    raise exception 'limite da lista por hora' using errcode = 'PT429';
  end if;

  insert into public.lista_de_espera (email) values (v_email) on conflict (email) do nothing;
end;
$$;

revoke all on function public.entrar_na_lista(text) from public, authenticated;
grant execute on function public.entrar_na_lista(text) to anon;
