-- Psique: tabelas do sistema (profissional, horários, pacientes, sessões, prontuário, pagamentos).
-- Regra geral: cada linha pertence a uma profissional (profissional_id) e o RLS só deixa
-- a dona ler e escrever. Visitantes do link público usam só as duas funções do fim do arquivo.

create extension if not exists btree_gist with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------
-- Profissional (uma por conta). Criada sozinha no cadastro.
-- ---------------------------------------------------------------
create table public.profissionais (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '' check (char_length(nome) <= 120),
  crp text check (char_length(crp) <= 30),
  apresentacao text check (char_length(apresentacao) <= 600),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60),
  fuso text not null default 'America/Sao_Paulo' check (char_length(fuso) <= 60),
  duracao_min smallint not null default 50 check (duracao_min between 15 and 240),
  intervalo_min smallint not null default 10 check (intervalo_min between 0 and 120),
  valor_padrao numeric(10, 2) check (valor_padrao >= 0),
  link_ativo boolean not null default false,
  antecedencia_horas smallint not null default 12 check (antecedencia_horas between 0 and 336),
  janela_dias smallint not null default 30 check (janela_dias between 1 and 120),
  modalidades text not null default 'ambas' check (modalidades in ('presencial', 'online', 'ambas')),
  criado_em timestamptz not null default now()
);

-- Horários de atendimento da semana (0 = domingo ... 6 = sábado), no fuso da profissional
create table public.disponibilidade (
  id bigint generated always as identity primary key,
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  dia_semana smallint not null check (dia_semana between 0 and 6),
  inicio time not null,
  fim time not null,
  check (fim > inicio)
);
create index disponibilidade_profissional on public.disponibilidade (profissional_id, dia_semana);

-- ---------------------------------------------------------------
-- Pacientes. Não há exclusão pelo app: o prontuário precisa ser guardado (CFP),
-- então o paciente é arquivado (ativo = false).
-- ---------------------------------------------------------------
create table public.pacientes (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  telefone text check (char_length(telefone) <= 30),
  email text check (char_length(email) <= 254),
  nascimento date,
  contato_emergencia text check (char_length(contato_emergencia) <= 200),
  valor_sessao numeric(10, 2) check (valor_sessao >= 0),
  observacoes text check (char_length(observacoes) <= 2000),
  origem text not null default 'manual' check (origem in ('manual', 'link')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, profissional_id)
);
create index pacientes_profissional on public.pacientes (profissional_id, ativo, nome);

-- ---------------------------------------------------------------
-- Sessões (a agenda). O banco recusa duas sessões ativas no mesmo horário.
-- ---------------------------------------------------------------
create table public.sessoes (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  paciente_id uuid not null,
  inicio timestamptz not null,
  fim timestamptz not null,
  status text not null default 'agendada' check (status in ('agendada', 'realizada', 'faltou', 'cancelada')),
  modalidade text not null default 'presencial' check (modalidade in ('presencial', 'online')),
  valor numeric(10, 2) check (valor >= 0),
  origem text not null default 'manual' check (origem in ('manual', 'link')),
  criado_em timestamptz not null default now(),
  check (fim > inicio),
  unique (id, profissional_id),
  foreign key (paciente_id, profissional_id) references public.pacientes (id, profissional_id) on delete restrict,
  constraint sessoes_sem_conflito exclude using gist (
    profissional_id with =,
    tstzrange(inicio, fim) with &&
  ) where (status <> 'cancelada')
);
create index sessoes_profissional_inicio on public.sessoes (profissional_id, inicio);
create index sessoes_paciente on public.sessoes (paciente_id, inicio desc);

-- ---------------------------------------------------------------
-- Prontuário: um registro por sessão ou avulso, em ordem cronológica.
-- ---------------------------------------------------------------
create table public.registros (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  paciente_id uuid not null,
  sessao_id uuid,
  data date not null default current_date,
  conteudo text not null check (char_length(conteudo) between 1 and 50000),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  foreign key (paciente_id, profissional_id) references public.pacientes (id, profissional_id) on delete restrict,
  foreign key (sessao_id, profissional_id) references public.sessoes (id, profissional_id) on delete set null (sessao_id)
);
create index registros_paciente on public.registros (paciente_id, data desc, criado_em desc);
create index registros_sessao on public.registros (sessao_id);

-- ---------------------------------------------------------------
-- Pagamentos: um por sessão realizada ou avulso.
-- ---------------------------------------------------------------
create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  paciente_id uuid not null,
  sessao_id uuid unique,
  descricao text check (char_length(descricao) <= 200),
  valor numeric(10, 2) not null check (valor > 0),
  vencimento date not null default current_date,
  status text not null default 'pendente' check (status in ('pendente', 'pago')),
  pago_em date,
  forma text check (forma in ('pix', 'dinheiro', 'cartao', 'transferencia', 'outro')),
  criado_em timestamptz not null default now(),
  check ((status = 'pago') = (pago_em is not null)),
  foreign key (paciente_id, profissional_id) references public.pacientes (id, profissional_id) on delete restrict,
  foreign key (sessao_id, profissional_id) references public.sessoes (id, profissional_id) on delete set null (sessao_id)
);
create index pagamentos_profissional on public.pagamentos (profissional_id, status, vencimento);
create index pagamentos_paciente on public.pagamentos (paciente_id);

-- ---------------------------------------------------------------
-- atualizado_em automático
-- ---------------------------------------------------------------
create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

create trigger pacientes_atualizado before update on public.pacientes
  for each row execute function public.tocar_atualizado_em();
create trigger registros_atualizado before update on public.registros
  for each row execute function public.tocar_atualizado_em();

-- ---------------------------------------------------------------
-- RLS: só a dona da conta vê e mexe nas próprias linhas
-- ---------------------------------------------------------------
alter table public.profissionais enable row level security;
alter table public.disponibilidade enable row level security;
alter table public.pacientes enable row level security;
alter table public.sessoes enable row level security;
alter table public.registros enable row level security;
alter table public.pagamentos enable row level security;

revoke all on public.profissionais, public.disponibilidade, public.pacientes,
  public.sessoes, public.registros, public.pagamentos from anon;

create policy "dona le" on public.profissionais for select to authenticated
  using (id = (select auth.uid()));
create policy "dona altera" on public.profissionais for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "dona" on public.disponibilidade for all to authenticated
  using (profissional_id = (select auth.uid())) with check (profissional_id = (select auth.uid()));
create policy "dona" on public.pacientes for all to authenticated
  using (profissional_id = (select auth.uid())) with check (profissional_id = (select auth.uid()));
create policy "dona" on public.sessoes for all to authenticated
  using (profissional_id = (select auth.uid())) with check (profissional_id = (select auth.uid()));
create policy "dona" on public.registros for all to authenticated
  using (profissional_id = (select auth.uid())) with check (profissional_id = (select auth.uid()));
create policy "dona" on public.pagamentos for all to authenticated
  using (profissional_id = (select auth.uid())) with check (profissional_id = (select auth.uid()));

-- Prontuário e pacientes não se apagam pelo app
revoke delete on public.pacientes, public.registros from authenticated;

-- ---------------------------------------------------------------
-- Cadastro: cria a profissional com um endereço (slug) único para o link
-- ---------------------------------------------------------------
create function public.criar_profissional() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  nome text := left(trim(coalesce(new.raw_user_meta_data ->> 'nome', '')), 120);
  base text;
  candidato text;
begin
  base := lower(extensions.unaccent(coalesce(nullif(nome, ''), split_part(new.email, '@', 1))));
  base := trim(both '-' from left(regexp_replace(base, '[^a-z0-9]+', '-', 'g'), 40));
  if char_length(base) < 3 then
    base := 'psi-' || coalesce(nullif(base, ''), 'agenda');
  end if;
  candidato := base;
  while exists (select 1 from public.profissionais p where p.slug = candidato) loop
    candidato := base || '-' || floor(random() * 9000 + 1000)::int;
  end loop;
  insert into public.profissionais (id, nome, slug) values (new.id, nome, candidato);
  return new;
end $$;

create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_profissional();

-- ---------------------------------------------------------------
-- Link público de agendamento
-- ---------------------------------------------------------------

-- O que o visitante pode ver: dados públicos da profissional, horários de atendimento
-- e os intervalos ocupados (sem nome de paciente nem nada além de início e fim).
create function public.agenda_publica(p_slug text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'nome', p.nome,
    'crp', p.crp,
    'apresentacao', p.apresentacao,
    'fuso', p.fuso,
    'duracao_min', p.duracao_min,
    'intervalo_min', p.intervalo_min,
    'antecedencia_horas', p.antecedencia_horas,
    'janela_dias', p.janela_dias,
    'modalidades', p.modalidades,
    'disponibilidade', coalesce((
      select json_agg(json_build_object('dia', d.dia_semana, 'inicio', to_char(d.inicio, 'HH24:MI'), 'fim', to_char(d.fim, 'HH24:MI')) order by d.dia_semana, d.inicio)
      from public.disponibilidade d where d.profissional_id = p.id
    ), '[]'::json),
    'ocupados', coalesce((
      select json_agg(json_build_object('inicio', s.inicio, 'fim', s.fim) order by s.inicio)
      from public.sessoes s
      where s.profissional_id = p.id and s.status <> 'cancelada'
        and s.fim > now() and s.inicio < now() + make_interval(days => p.janela_dias + 1)
    ), '[]'::json)
  )
  from public.profissionais p
  where p.slug = lower(p_slug) and p.link_ativo
$$;

-- Marca uma sessão pelo link. Confere tudo de novo no banco: horário dentro do atendimento,
-- antecedência, janela, conflito e limite de pedidos por telefone.
create function public.agendar_publico(
  p_slug text, p_inicio timestamptz, p_nome text, p_telefone text, p_email text, p_modalidade text
) returns json
language plpgsql security definer set search_path = '' as $$
declare
  p public.profissionais;
  local_inicio timestamp;
  hora time;
  fone text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  nome text := left(trim(coalesce(p_nome, '')), 120);
  email text := nullif(left(lower(trim(coalesce(p_email, ''))), 254), '');
  modalidade text := coalesce(nullif(p_modalidade, ''), 'presencial');
  pac_id uuid;
  valor numeric(10, 2);
begin
  select * into p from public.profissionais where slug = lower(p_slug) and link_ativo;
  if not found then
    return json_build_object('erro', 'indisponivel');
  end if;

  if char_length(nome) < 2 or char_length(fone) not between 10 and 13 then
    return json_build_object('erro', 'dados');
  end if;
  if modalidade not in ('presencial', 'online')
     or (p.modalidades <> 'ambas' and modalidade <> p.modalidades) then
    return json_build_object('erro', 'dados');
  end if;

  if p_inicio < now() + make_interval(hours => p.antecedencia_horas)
     or p_inicio > now() + make_interval(days => p.janela_dias + 1)
     or extract(second from p_inicio) <> 0 then
    return json_build_object('erro', 'horario');
  end if;

  local_inicio := p_inicio at time zone p.fuso;
  hora := local_inicio::time;
  if not exists (
    select 1 from public.disponibilidade d
    where d.profissional_id = p.id
      and d.dia_semana = extract(dow from local_inicio)
      and hora >= d.inicio
      and hora + make_interval(mins => p.duracao_min) <= d.fim
      and hora + make_interval(mins => p.duracao_min) > hora -- não passa da meia-noite
      and (extract(epoch from (hora - d.inicio))::int % ((p.duracao_min + p.intervalo_min) * 60)) = 0
  ) then
    return json_build_object('erro', 'horario');
  end if;

  -- Contra abuso: no máximo 2 sessões futuras pelo link por telefone, e 20 pedidos por hora no total
  if (select count(*) from public.sessoes s join public.pacientes pa on pa.id = s.paciente_id
      where s.profissional_id = p.id and s.origem = 'link' and s.status = 'agendada' and s.inicio > now()
        and regexp_replace(coalesce(pa.telefone, ''), '\D', '', 'g') = fone) >= 2
     or (select count(*) from public.sessoes s
         where s.profissional_id = p.id and s.origem = 'link' and s.criado_em > now() - interval '1 hour') >= 20 then
    return json_build_object('erro', 'limite');
  end if;

  select pa.id, pa.valor_sessao into pac_id, valor from public.pacientes pa
  where pa.profissional_id = p.id and pa.ativo
    and regexp_replace(coalesce(pa.telefone, ''), '\D', '', 'g') = fone
  order by pa.criado_em limit 1;

  -- Paciente novo e sessão entram juntas: se o horário acabou de ser ocupado, nada fica gravado
  begin
    if pac_id is null then
      insert into public.pacientes (profissional_id, nome, telefone, email, origem)
      values (p.id, nome, left(trim(p_telefone), 30), email, 'link')
      returning id into pac_id;
    end if;
    insert into public.sessoes (profissional_id, paciente_id, inicio, fim, modalidade, valor, origem)
    values (p.id, pac_id, p_inicio, p_inicio + make_interval(mins => p.duracao_min), modalidade,
            coalesce(valor, p.valor_padrao), 'link');
  exception when exclusion_violation then
    return json_build_object('erro', 'ocupado');
  end;

  return json_build_object('ok', true);
end $$;

revoke all on function public.agenda_publica(text) from public;
revoke all on function public.agendar_publico(text, timestamptz, text, text, text, text) from public;
revoke all on function public.criar_profissional() from public, anon, authenticated;
grant execute on function public.agenda_publica(text) to anon, authenticated;
grant execute on function public.agendar_publico(text, timestamptz, text, text, text, text) to anon, authenticated;
