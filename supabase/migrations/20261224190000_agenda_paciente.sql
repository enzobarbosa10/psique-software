-- O paciente cancela e remarca pelo link, e a profissional bloqueia períodos (férias, feriados).
-- Só acrescenta: agenda_publica e agendar_publico mantêm a assinatura e o formato de retorno.

-- ---------------------------------------------------------------
-- Bloqueios: o link não oferece nem aceita horários dentro deles. Sessões já marcadas ficam.
-- ---------------------------------------------------------------
create table public.bloqueios (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  inicio timestamptz not null,
  fim timestamptz not null,
  motivo text check (char_length(motivo) <= 120),
  criado_em timestamptz not null default now(),
  check (fim > inicio)
);
create index bloqueios_profissional on public.bloqueios (profissional_id, fim);

alter table public.bloqueios enable row level security;
revoke all on public.bloqueios from anon;
create policy "dona" on public.bloqueios for all to authenticated
  using (profissional_id = (select auth.uid())) with check (profissional_id = (select auth.uid()));

-- Até quando a profissional já viu o que chegou pelo link
alter table public.profissionais add column novidades_vistas_em timestamptz not null default now();

-- ---------------------------------------------------------------
-- Link da sessão. O sorteio roda uma vez por linha, então as sessões antigas também
-- recebem um token só delas (244 bits, como em formularios).
-- ---------------------------------------------------------------
alter table public.sessoes
  add column link_token text not null unique
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
    check (link_token ~ '^[0-9a-f]{64}$'),
  add column cancelada_pelo_paciente_em timestamptz,
  add column remarcada_pelo_paciente_em timestamptz;

-- ---------------------------------------------------------------
-- Funções internas: só as funções públicas abaixo as chamam
-- ---------------------------------------------------------------

-- Só os dígitos, sem o 55 do Brasil: "+55 (11) 98888-7777" e "11988887777" são o mesmo número
create function public.fone_normal(p_fone text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(coalesce(p_fone, ''), '\D', '', 'g'), '^55(\d{10,11})$', '\1')
$$;

-- Nome sem acento, sem diferença de caixa e sem espaços repetidos, só para comparar
create function public.nome_normal(p_nome text) returns text
language sql stable set search_path = '' as $$
  select trim(regexp_replace(lower(extensions.unaccent(normalize(coalesce(p_nome, ''), nfc))), '\s+', ' ', 'g'))
$$;

-- Uma fila por profissional: pedidos simultâneos são conferidos um depois do outro
create function public.travar_agenda(p_profissional uuid) returns void
language sql set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended('agenda:' || p_profissional::text, 0))
$$;

-- O que o visitante pode ver. p_ignorar tira dos ocupados a sessão que está sendo remarcada.
create function public.agenda_da_profissional(p public.profissionais, p_ignorar uuid) returns json
language sql stable set search_path = '' as $$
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
      select json_agg(json_build_object('inicio', o.inicio, 'fim', o.fim) order by o.inicio)
      from (
        select s.inicio, s.fim from public.sessoes s
        where s.profissional_id = p.id and s.status <> 'cancelada' and s.id is distinct from p_ignorar
        union all
        select b.inicio, b.fim from public.bloqueios b where b.profissional_id = p.id
      ) o
      where o.fim > now() and o.inicio < now() + make_interval(days => p.janela_dias + 1)
    ), '[]'::json)
  )
$$;

-- Confere um horário pedido pelo link, para marcar ou remarcar. Devolve null se está livre,
-- 'horario' se não é oferecido ou 'ocupado' se já tem sessão.
create function public.conferir_horario(
  p public.profissionais, p_inicio timestamptz, p_duracao interval, p_ignorar uuid
) returns text
language plpgsql set search_path = '' as $$
declare
  local_inicio timestamp;
  hora time;
begin
  if p_inicio is null
     or p_inicio < now() + make_interval(hours => p.antecedencia_horas)
     or p_inicio > now() + make_interval(days => p.janela_dias + 1)
     or extract(second from p_inicio) <> 0 then
    return 'horario';
  end if;

  local_inicio := p_inicio at time zone p.fuso;
  hora := local_inicio::time;
  if not exists (
    select 1 from public.disponibilidade d
    where d.profissional_id = p.id
      and d.dia_semana = extract(dow from local_inicio)
      and hora >= d.inicio
      and hora + p_duracao <= d.fim
      and hora + p_duracao > hora -- não passa da meia-noite
      and (extract(epoch from (hora - d.inicio))::int % ((p.duracao_min + p.intervalo_min) * 60)) = 0
  ) then
    return 'horario';
  end if;

  if exists (
    select 1 from public.bloqueios b
    where b.profissional_id = p.id and b.inicio < p_inicio + p_duracao and b.fim > p_inicio
  ) then
    return 'horario';
  end if;

  if exists (
    select 1 from public.sessoes s
    where s.profissional_id = p.id and s.status <> 'cancelada' and s.id is distinct from p_ignorar
      and s.inicio < p_inicio + p_duracao and s.fim > p_inicio
  ) then
    return 'ocupado';
  end if;

  return null;
end $$;

-- ---------------------------------------------------------------
-- Link de agendamento
-- ---------------------------------------------------------------
create or replace function public.agenda_publica(p_slug text) returns json
language sql stable security definer set search_path = '' as $$
  select public.agenda_da_profissional(p, null)
  from public.profissionais p
  where p.slug = lower(p_slug) and p.link_ativo
$$;

-- Marca uma sessão pelo link e devolve o token dela
create or replace function public.agendar_publico(
  p_slug text, p_inicio timestamptz, p_nome text, p_telefone text, p_email text, p_modalidade text
) returns json
language plpgsql security definer set search_path = '' as $$
declare
  p public.profissionais;
  v_fone text := public.fone_normal(p_telefone);
  v_nome text := left(trim(coalesce(p_nome, '')), 120);
  v_email text := nullif(left(lower(trim(coalesce(p_email, ''))), 254), '');
  v_modalidade text := coalesce(nullif(p_modalidade, ''), 'presencial');
  v_duracao interval;
  v_erro text;
  v_fichas uuid[];
  v_paciente uuid;
  v_valor numeric(10, 2);
  v_token text;
begin
  select * into p from public.profissionais where slug = lower(p_slug) and link_ativo;
  if not found then
    return json_build_object('erro', 'indisponivel');
  end if;

  if char_length(v_nome) < 2 or char_length(v_fone) not between 10 and 13 then
    return json_build_object('erro', 'dados');
  end if;
  if v_modalidade not in ('presencial', 'online')
     or (p.modalidades <> 'ambas' and v_modalidade <> p.modalidades) then
    return json_build_object('erro', 'dados');
  end if;

  perform public.travar_agenda(p.id);

  -- O horário vem antes do limite: senão, pedir um horário já ocupado revelaria, sem marcar nada,
  -- se aquele telefone tem sessões aqui
  v_duracao := make_interval(mins => p.duracao_min);
  v_erro := public.conferir_horario(p, p_inicio, v_duracao, null);
  if v_erro is not null then
    return json_build_object('erro', v_erro);
  end if;

  -- Contra abuso: no máximo 2 sessões futuras pelo link por telefone
  if (select count(*) from public.sessoes s join public.pacientes pa on pa.id = s.paciente_id
      where s.profissional_id = p.id and s.origem = 'link' and s.status = 'agendada' and s.inicio > now()
        and public.fone_normal(pa.telefone) = v_fone) >= 2 then
    return json_build_object('erro', 'limite');
  end if;

  -- Reaproveita a ficha só com telefone e nome iguais, e só se houver uma. O telefone sozinho não
  -- basta: mãe e filho usam o mesmo, e a evolução iria para o prontuário errado.
  select array_agg(pa.id) into v_fichas from public.pacientes pa
  where pa.profissional_id = p.id and pa.ativo
    and public.fone_normal(pa.telefone) = v_fone
    and public.nome_normal(pa.nome) = public.nome_normal(v_nome);
  if cardinality(v_fichas) = 1 then
    select pa.id, pa.valor_sessao into v_paciente, v_valor from public.pacientes pa where pa.id = v_fichas[1];
  end if;

  -- Fichas novas pelo link: até 20 por hora e 40 por dia. Um robô trocando de telefone para aqui,
  -- e quem já é paciente continua conseguindo marcar.
  if v_paciente is null and (
    select count(*) filter (where pa.criado_em > now() - interval '1 hour') >= 20 or count(*) >= 40
    from public.pacientes pa
    where pa.profissional_id = p.id and pa.origem = 'link' and pa.criado_em > now() - interval '1 day'
  ) then
    return json_build_object('erro', 'limite');
  end if;

  -- Paciente novo e sessão entram juntos: se a profissional ocupou o horário agora mesmo, nada fica gravado
  begin
    if v_paciente is null then
      insert into public.pacientes (profissional_id, nome, telefone, email, origem)
      values (p.id, v_nome, left(trim(p_telefone), 30), v_email, 'link')
      returning id into v_paciente;
    end if;
    insert into public.sessoes (profissional_id, paciente_id, inicio, fim, modalidade, valor, origem)
    values (p.id, v_paciente, p_inicio, p_inicio + v_duracao, v_modalidade, coalesce(v_valor, p.valor_padrao), 'link')
    returning link_token into v_token;
  exception when exclusion_violation then
    return json_build_object('erro', 'ocupado');
  end;

  return json_build_object('ok', true, 'token', v_token);
end $$;

-- ---------------------------------------------------------------
-- Link da sessão: só com o token, sem o nome do paciente
-- ---------------------------------------------------------------
create function public.sessao_publica(p_token text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'estado', case
      when s.status = 'cancelada' then 'cancelada'
      when s.status <> 'agendada' or s.fim <= now() then 'encerrada'
      else 'marcada'
    end,
    'profissional', p.nome,
    'crp', p.crp,
    'inicio', s.inicio,
    'fim', s.fim,
    'fuso', p.fuso,
    'modalidade', s.modalidade,
    'pode_alterar', s.status = 'agendada' and s.inicio > now()
      and s.inicio >= now() + make_interval(hours => p.antecedencia_horas),
    'agenda', case when p.link_ativo then public.agenda_da_profissional(p, s.id) end
  )
  from public.sessoes s join public.profissionais p on p.id = s.profissional_id
  where s.link_token = p_token
$$;

-- Encontra a sessão do token já com a agenda travada, para cancelar ou remarcar
create function public.travar_sessao_do_link(p_token text) returns public.sessoes
language plpgsql set search_path = '' as $$
declare
  s public.sessoes;
begin
  select * into s from public.sessoes where link_token = p_token;
  if found then
    perform public.travar_agenda(s.profissional_id);
    select * into s from public.sessoes where link_token = p_token for update;
  end if;
  return s;
end $$;

-- Cancelar duas vezes (toque repetido, conexão que caiu) dá certo e não muda a data do cancelamento
create function public.cancelar_sessao_publica(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  s public.sessoes := public.travar_sessao_do_link(p_token);
  p public.profissionais;
begin
  if s.status = 'cancelada' then
    return json_build_object('ok', true);
  end if;
  if s.id is null or s.status <> 'agendada' then
    return json_build_object('erro', 'indisponivel');
  end if;
  select * into p from public.profissionais where id = s.profissional_id;
  if s.inicio <= now() or s.inicio < now() + make_interval(hours => p.antecedencia_horas) then
    return json_build_object('erro', 'prazo');
  end if;

  update public.sessoes set status = 'cancelada', cancelada_pelo_paciente_em = now() where id = s.id;
  delete from public.pagamentos where sessao_id = s.id and status = 'pendente';
  return json_build_object('ok', true);
end $$;

-- Muda a própria sessão de lugar, com a mesma duração. Se o novo horário não serve, nada muda.
create function public.remarcar_sessao_publica(p_token text, p_inicio timestamptz) returns json
language plpgsql security definer set search_path = '' as $$
declare
  s public.sessoes := public.travar_sessao_do_link(p_token);
  p public.profissionais;
  v_erro text;
begin
  if s.id is null or s.status <> 'agendada' then
    return json_build_object('erro', 'indisponivel');
  end if;
  select * into p from public.profissionais where id = s.profissional_id;
  if s.inicio <= now() or s.inicio < now() + make_interval(hours => p.antecedencia_horas) then
    return json_build_object('erro', 'prazo');
  end if;
  if not p.link_ativo then
    return json_build_object('erro', 'indisponivel');
  end if;
  -- Já está nesse horário (pedido repetido): nada a fazer e nada a avisar
  if p_inicio = s.inicio then
    return json_build_object('ok', true);
  end if;

  v_erro := public.conferir_horario(p, p_inicio, s.fim - s.inicio, s.id);
  if v_erro is not null then
    return json_build_object('erro', v_erro);
  end if;

  begin
    update public.sessoes
    set inicio = p_inicio, fim = p_inicio + (s.fim - s.inicio), remarcada_pelo_paciente_em = now()
    where id = s.id;
  exception when exclusion_violation then
    return json_build_object('erro', 'ocupado');
  end;
  -- A cobrança pendente que vencia no dia da sessão acompanha a nova data
  update public.pagamentos set vencimento = (p_inicio at time zone p.fuso)::date
  where sessao_id = s.id and status = 'pendente' and vencimento = (s.inicio at time zone p.fuso)::date;
  return json_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------
revoke all on function public.fone_normal(text) from public, anon, authenticated;
revoke all on function public.nome_normal(text) from public, anon, authenticated;
revoke all on function public.travar_agenda(uuid) from public, anon, authenticated;
revoke all on function public.agenda_da_profissional(public.profissionais, uuid) from public, anon, authenticated;
revoke all on function public.conferir_horario(public.profissionais, timestamptz, interval, uuid) from public, anon, authenticated;
revoke all on function public.travar_sessao_do_link(text) from public, anon, authenticated;

revoke all on function public.sessao_publica(text) from public;
revoke all on function public.cancelar_sessao_publica(text) from public;
revoke all on function public.remarcar_sessao_publica(text, timestamptz) from public;
grant execute on function public.sessao_publica(text) to anon, authenticated;
grant execute on function public.cancelar_sessao_publica(text) to anon, authenticated;
grant execute on function public.remarcar_sessao_publica(text, timestamptz) to anon, authenticated;
