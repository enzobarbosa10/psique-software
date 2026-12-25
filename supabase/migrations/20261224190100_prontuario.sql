-- Prontuário: nenhum texto se perde.
-- 1) registros_versoes guarda o que havia antes de cada alteração. Quem grava é o banco; a dona só lê.
-- 2) rascunhos guarda o que está sendo digitado e ainda não foi salvo no prontuário.

create table public.registros_versoes (
  id bigint generated always as identity primary key,
  registro_id uuid not null references public.registros (id) on delete cascade,
  profissional_id uuid not null references public.profissionais (id) on delete cascade,
  conteudo text not null,
  data date not null,
  substituida_em timestamptz not null default now()
);
create index registros_versoes_registro on public.registros_versoes (registro_id, id desc);
create index registros_versoes_profissional on public.registros_versoes (profissional_id);

alter table public.registros_versoes enable row level security;
revoke all on public.registros_versoes from public, anon, authenticated;
grant select on public.registros_versoes to authenticated;
create policy "dona le" on public.registros_versoes for select to authenticated
  using (profissional_id = (select auth.uid()));

-- security definer porque a dona não tem permissão de gravar nesta tabela
create function public.guardar_versao_registro() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.registros_versoes (registro_id, profissional_id, conteudo, data)
  values (old.id, old.profissional_id, old.conteudo, old.data);
  return null;
end $$;
revoke all on function public.guardar_versao_registro() from public, anon, authenticated;

-- Registros antigos têm quebra de linha do Windows. Trocar só a quebra não é mudança de texto.
create trigger registros_guardar_versao after update on public.registros
  for each row when (
    replace(old.conteudo, E'\r\n', E'\n') is distinct from replace(new.conteudo, E'\r\n', E'\n')
    or old.data is distinct from new.data
  ) execute function public.guardar_versao_registro();

-- Um rascunho por chave ("paciente:<id>", "sessao:<id>", "registro:<id>"). atualizado_em é sempre
-- a hora do banco e serve de senha: só grava por cima quem informa a hora do último rascunho que viu.
-- Ao salvar o registro o texto é apagado (fica ''), e a linha vazia recusa um rascunho atrasado.
create table public.rascunhos (
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  chave text not null check (char_length(chave) between 1 and 80),
  conteudo text not null check (char_length(conteudo) <= 50000),
  atualizado_em timestamptz not null default now(),
  primary key (profissional_id, chave)
);

create trigger rascunhos_atualizado before insert or update on public.rascunhos
  for each row execute function public.tocar_atualizado_em();

alter table public.rascunhos enable row level security;
revoke all on public.rascunhos from public, anon;
create policy "dona" on public.rascunhos for all to authenticated
  using (profissional_id = (select auth.uid())) with check (profissional_id = (select auth.uid()));
