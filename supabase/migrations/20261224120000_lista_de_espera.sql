-- Lista de espera da landing page. Guarda só o e-mail e a data.
create table public.lista_de_espera (
  id bigint generated always as identity primary key,
  email text not null unique check (char_length(email) <= 254),
  criado_em timestamptz not null default now()
);

-- RLS ligado e nenhuma regra: visitantes e contas comuns não leem nem escrevem.
-- Só o servidor do site, com a chave secreta, acessa esta tabela.
alter table public.lista_de_espera enable row level security;
revoke all on public.lista_de_espera from anon, authenticated;
grant select, insert on public.lista_de_espera to service_role;
