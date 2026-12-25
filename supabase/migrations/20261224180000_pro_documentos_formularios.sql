-- Plano Pro, documentos e formulários.
-- Regra do Pro: criar e editar pede plano ativo; ler continua liberado para sempre,
-- então quem volta para o Grátis não perde nada do que já fez.

-- ---------------------------------------------------------------
-- Assinatura. Fica fora de "profissionais" porque a dona pode alterar aquela tabela:
-- aqui ela só lê. Quem grava é a função do teste e o comando "npm run acesso -- pro".
-- ---------------------------------------------------------------
create table public.assinaturas (
  profissional_id uuid primary key references public.profissionais (id) on delete cascade,
  pro_ate timestamptz not null,
  origem text not null check (origem in ('teste', 'assinatura')),
  teste_em timestamptz, -- quando usou o teste grátis (só uma vez por conta)
  atualizado_em timestamptz not null default now()
);

alter table public.assinaturas enable row level security;
revoke all on public.assinaturas from anon, authenticated;
grant select on public.assinaturas to authenticated;
create policy "dona le" on public.assinaturas for select to authenticated
  using (profissional_id = (select auth.uid()));

create function public.tem_pro() returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.assinaturas a
    where a.profissional_id = (select auth.uid()) and a.pro_ate > now()
  )
$$;
revoke all on function public.tem_pro() from public, anon;
grant execute on function public.tem_pro() to authenticated;

-- Começa o teste de 7 dias (o mesmo número de SITE.trialDays). Devolve false se já foi usado
-- ou se o Pro já está ativo.
create function public.iniciar_teste() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
begin
  if eu is null then
    return false;
  end if;
  insert into public.assinaturas as a (profissional_id, pro_ate, origem, teste_em)
  values (eu, now() + interval '7 days', 'teste', now())
  on conflict (profissional_id) do update
    set pro_ate = excluded.pro_ate, origem = 'teste', teste_em = now(), atualizado_em = now()
    where a.teste_em is null and a.pro_ate <= now();
  return found;
end $$;
revoke all on function public.iniciar_teste() from public, anon;
grant execute on function public.iniciar_teste() to authenticated;

-- ---------------------------------------------------------------
-- Modelos de documentos. Os que já vêm prontos moram no código (src/lib/documentos.ts);
-- "base" marca a versão da profissional para um deles. Sem base = modelo criado por ela.
-- ---------------------------------------------------------------
create table public.modelos_documento (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  base text check (base in ('recibo', 'declaracao')),
  titulo text not null check (char_length(titulo) between 1 and 120),
  corpo text not null check (char_length(corpo) between 1 and 10000),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (profissional_id, base)
);

-- Documento emitido: uma cópia fechada. O texto não muda depois; se saiu errado, é cancelado.
create table public.documentos (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  paciente_id uuid not null,
  sessao_id uuid,
  titulo text not null check (char_length(titulo) between 1 and 120),
  corpo text not null check (char_length(corpo) between 1 and 10000),
  assinante_nome text not null check (char_length(assinante_nome) between 1 and 120),
  assinante_crp text check (char_length(assinante_crp) <= 30),
  emitido_em date not null default current_date,
  cancelado_em timestamptz,
  criado_em timestamptz not null default now(),
  foreign key (paciente_id, profissional_id) references public.pacientes (id, profissional_id) on delete no action,
  foreign key (sessao_id, profissional_id) references public.sessoes (id, profissional_id) on delete set null (sessao_id)
);
create index documentos_profissional on public.documentos (profissional_id);
create index documentos_paciente on public.documentos (paciente_id, criado_em desc);
create index documentos_sessao on public.documentos (sessao_id);

-- ---------------------------------------------------------------
-- Formulários. perguntas: [{ id, texto, tipo: curta|longa|escolha|varias, opcoes: [], obrigatoria }]
-- ---------------------------------------------------------------
create table public.modelos_formulario (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  base text check (base in ('anamnese-adulto', 'anamnese-infantil')),
  titulo text not null check (char_length(titulo) between 1 and 120),
  introducao text check (char_length(introducao) <= 1000),
  perguntas jsonb not null check (
    jsonb_typeof(perguntas) = 'array' and jsonb_array_length(perguntas) between 1 and 60 and char_length(perguntas::text) <= 60000
  ),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (profissional_id, base)
);

-- Formulário enviado a um paciente: guarda uma cópia das perguntas, então editar o modelo
-- não mexe no que já foi respondido. O token do link tem 244 bits sorteados.
create table public.formularios (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  paciente_id uuid not null,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  titulo text not null check (char_length(titulo) between 1 and 120),
  introducao text check (char_length(introducao) <= 1000),
  perguntas jsonb not null check (
    jsonb_typeof(perguntas) = 'array' and jsonb_array_length(perguntas) between 1 and 60 and char_length(perguntas::text) <= 60000
  ),
  respostas jsonb,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '30 days',
  respondido_em timestamptz, -- também é o momento do aceite do paciente
  cancelado_em timestamptz,
  check ((respostas is null) = (respondido_em is null)),
  check (cancelado_em is null or respondido_em is null),
  foreign key (paciente_id, profissional_id) references public.pacientes (id, profissional_id) on delete no action
);
create index formularios_profissional on public.formularios (profissional_id);
create index formularios_paciente on public.formularios (paciente_id, criado_em desc);

create trigger modelos_documento_atualizado before update on public.modelos_documento
  for each row execute function public.tocar_atualizado_em();
create trigger modelos_formulario_atualizado before update on public.modelos_formulario
  for each row execute function public.tocar_atualizado_em();

-- ---------------------------------------------------------------
-- RLS e permissões por coluna: respostas, token e datas nunca são gravados pela profissional
-- ---------------------------------------------------------------
alter table public.modelos_documento enable row level security;
alter table public.documentos enable row level security;
alter table public.modelos_formulario enable row level security;
alter table public.formularios enable row level security;

revoke all on public.modelos_documento, public.documentos, public.modelos_formulario, public.formularios
  from anon, authenticated;

grant select, delete on public.modelos_documento, public.modelos_formulario to authenticated;
grant insert (base, titulo, corpo), update (titulo, corpo) on public.modelos_documento to authenticated;
grant insert (base, titulo, introducao, perguntas), update (titulo, introducao, perguntas)
  on public.modelos_formulario to authenticated;

grant select on public.documentos, public.formularios to authenticated;
grant insert (paciente_id, sessao_id, titulo, corpo, assinante_nome, assinante_crp, emitido_em),
  update (cancelado_em) on public.documentos to authenticated;
grant insert (paciente_id, titulo, introducao, perguntas), update (cancelado_em) on public.formularios to authenticated;

create policy "dona le" on public.modelos_documento for select to authenticated
  using (profissional_id = (select auth.uid()));
create policy "dona apaga" on public.modelos_documento for delete to authenticated
  using (profissional_id = (select auth.uid()));
create policy "pro cria" on public.modelos_documento for insert to authenticated
  with check (profissional_id = (select auth.uid()) and (select public.tem_pro()));
create policy "pro altera" on public.modelos_documento for update to authenticated
  using (profissional_id = (select auth.uid()))
  with check (profissional_id = (select auth.uid()) and (select public.tem_pro()));

create policy "dona le" on public.modelos_formulario for select to authenticated
  using (profissional_id = (select auth.uid()));
create policy "dona apaga" on public.modelos_formulario for delete to authenticated
  using (profissional_id = (select auth.uid()));
create policy "pro cria" on public.modelos_formulario for insert to authenticated
  with check (profissional_id = (select auth.uid()) and (select public.tem_pro()));
create policy "pro altera" on public.modelos_formulario for update to authenticated
  using (profissional_id = (select auth.uid()))
  with check (profissional_id = (select auth.uid()) and (select public.tem_pro()));

-- Cancelar não pede Pro: é um cuidado com o paciente, não um recurso
create policy "dona le" on public.documentos for select to authenticated
  using (profissional_id = (select auth.uid()));
create policy "pro emite" on public.documentos for insert to authenticated
  with check (profissional_id = (select auth.uid()) and (select public.tem_pro()));
create policy "dona cancela" on public.documentos for update to authenticated
  using (profissional_id = (select auth.uid())) with check (profissional_id = (select auth.uid()));

create policy "dona le" on public.formularios for select to authenticated
  using (profissional_id = (select auth.uid()));
create policy "pro envia" on public.formularios for insert to authenticated
  with check (profissional_id = (select auth.uid()) and (select public.tem_pro()));
create policy "dona cancela" on public.formularios for update to authenticated
  using (profissional_id = (select auth.uid())) with check (profissional_id = (select auth.uid()));

-- ---------------------------------------------------------------
-- Link do paciente (sem conta). Só funciona com o token, não mostra o nome do paciente
-- e, depois de respondido, não devolve mais nada.
-- ---------------------------------------------------------------
create function public.formulario_publico(p_token text) returns json
language sql stable security definer set search_path = '' as $$
  select case
    when f.respondido_em is not null then json_build_object('estado', 'respondido')
    when f.cancelado_em is not null or f.expira_em <= now() then json_build_object('estado', 'fechado')
    else json_build_object(
      'estado', 'aberto',
      'profissional', p.nome,
      'crp', p.crp,
      'titulo', f.titulo,
      'introducao', f.introducao,
      'perguntas', f.perguntas
    )
  end
  from public.formularios f join public.profissionais p on p.id = f.profissional_id
  where f.token = p_token
$$;

-- Grava as respostas uma única vez. Confere cada uma contra as perguntas guardadas.
create function public.responder_formulario(p_token text, p_respostas jsonb, p_aceite boolean) returns json
language plpgsql security definer set search_path = '' as $$
declare
  f public.formularios;
  q jsonb;
  r jsonb;
  limpas jsonb := '{}'::jsonb;
  vazia boolean;
begin
  select * into f from public.formularios where token = p_token for update;
  if not found or f.cancelado_em is not null or f.expira_em <= now() then
    return json_build_object('erro', 'fechado');
  end if;
  if f.respondido_em is not null then
    return json_build_object('erro', 'respondido');
  end if;
  if p_aceite is not true then
    return json_build_object('erro', 'aceite');
  end if;
  if jsonb_typeof(p_respostas) is distinct from 'object' or char_length(p_respostas::text) > 400000 then
    return json_build_object('erro', 'dados');
  end if;

  for q in select value from jsonb_array_elements(f.perguntas) loop
    r := p_respostas -> (q ->> 'id');
    vazia := r is null or r = 'null'::jsonb or r = '""'::jsonb or r = '[]'::jsonb;
    if vazia then
      if coalesce((q ->> 'obrigatoria')::boolean, false) then
        return json_build_object('erro', 'dados');
      end if;
      continue;
    end if;
    if q ->> 'tipo' = 'varias' then
      if jsonb_typeof(r) <> 'array' or not (coalesce(q -> 'opcoes', '[]'::jsonb) @> r) then
        return json_build_object('erro', 'dados');
      end if;
    elsif jsonb_typeof(r) <> 'string' or char_length(r #>> '{}') > 5000 then
      return json_build_object('erro', 'dados');
    elsif q ->> 'tipo' = 'escolha' and not (coalesce(q -> 'opcoes', '[]'::jsonb) @> jsonb_build_array(r)) then
      return json_build_object('erro', 'dados');
    end if;
    limpas := limpas || jsonb_build_object(q ->> 'id', r);
  end loop;

  update public.formularios set respostas = limpas, respondido_em = now() where id = f.id;
  return json_build_object('ok', true);
end $$;

revoke all on function public.formulario_publico(text) from public;
revoke all on function public.responder_formulario(text, jsonb, boolean) from public;
grant execute on function public.formulario_publico(text) to anon, authenticated;
grant execute on function public.responder_formulario(text, jsonb, boolean) to anon, authenticated;
