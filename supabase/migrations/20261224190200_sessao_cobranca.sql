-- Sessão e cobrança mudam juntas, na mesma transação: ou tudo é gravado, ou nada.
-- As funções rodam com as permissões de quem chama (security invoker), então o RLS continua
-- valendo: sessão ou paciente de outra conta simplesmente não aparece.

-- Chave Pix que entra no texto de cobrança. Só a dona lê; a agenda pública não a devolve.
alter table public.profissionais
  add column chave_pix text check (char_length(chave_pix) between 1 and 140);

-- ---------------------------------------------------------------
-- Cria uma ou várias sessões, com paciente da lista (p_paciente) ou novo (p_novo_nome).
-- Horário ocupado fica de fora e não derruba os outros. Se nenhum couber, nada é gravado,
-- nem a ficha do paciente novo.
-- ---------------------------------------------------------------
create function public.criar_sessoes(
  p_paciente uuid, p_novo_nome text, p_inicios timestamptz[], p_duracao int, p_modalidade text, p_valor numeric
) returns json
language plpgsql security invoker set search_path = '' as $$
declare
  v_paciente uuid := p_paciente;
  v_nome text := trim(coalesce(p_novo_nome, ''));
  v_valor numeric(10, 2);
  v_inicio timestamptz;
  v_id uuid;
  v_primeira uuid;
  v_criadas int := 0;
begin
  if coalesce(cardinality(p_inicios), 0) not between 1 and 26
     or exists (select 1 from unnest(p_inicios) i where i is null or not isfinite(i))
     or p_duracao is null or p_duracao not between 15 and 240
     or p_modalidade is null or p_modalidade not in ('presencial', 'online')
     or p_valor not between 0 and 99999999.99 then
    return json_build_object('erro', 'dados');
  end if;

  if v_paciente is not null then
    select pa.valor_sessao into v_valor from public.pacientes pa where pa.id = v_paciente;
    if not found then
      return json_build_object('erro', 'paciente');
    end if;
  elsif char_length(v_nome) not between 1 and 120 then
    return json_build_object('erro', 'paciente');
  end if;

  v_valor := coalesce(p_valor, v_valor, (select p.valor_padrao from public.profissionais p where p.id = auth.uid()));

  begin
    if v_paciente is null then
      insert into public.pacientes (nome) values (v_nome) returning id into v_paciente;
    end if;

    foreach v_inicio in array p_inicios loop
      begin
        insert into public.sessoes (paciente_id, inicio, fim, modalidade, valor)
        values (v_paciente, v_inicio, v_inicio + make_interval(mins => p_duracao), p_modalidade, v_valor)
        returning id into v_id;
        v_primeira := coalesce(v_primeira, v_id);
        v_criadas := v_criadas + 1;
      exception when exclusion_violation then
        null; -- só esta semana fica de fora
      end;
    end loop;

    if v_criadas = 0 then
      raise exclusion_violation; -- desfaz também a ficha nova
    end if;
  exception when exclusion_violation then
    return json_build_object('erro', 'ocupado');
  end;

  return json_build_object('ok', true, 'primeira', v_primeira, 'criadas', v_criadas);
end $$;

-- ---------------------------------------------------------------
-- Altera a sessão e acerta a cobrança pendente dela. Cobrança paga nunca muda aqui.
-- "cobranca" diz o que aconteceu: 'atualizada', 'removida' (sessão ficou sem valor),
-- 'paga' (o valor mudou, mas o pagamento registrado ficou como estava) ou null.
-- ---------------------------------------------------------------
create function public.alterar_sessao(
  p_id uuid, p_inicio timestamptz, p_fim timestamptz, p_modalidade text, p_valor numeric
) returns json
language plpgsql security invoker set search_path = '' as $$
declare
  s public.sessoes;
  g public.pagamentos;
  v_valor numeric(10, 2);
  v_fuso text;
  v_dia_antigo date;
  v_vencimento date;
  v_cobranca text;
begin
  if p_inicio is null or p_fim is null or not isfinite(p_inicio) or not isfinite(p_fim)
     or p_fim - p_inicio not between interval '15 minutes' and interval '240 minutes'
     or p_modalidade is null or p_modalidade not in ('presencial', 'online')
     or p_valor not between 0 and 99999999.99 then
    return json_build_object('erro', 'dados');
  end if;
  v_valor := p_valor;

  select * into s from public.sessoes where id = p_id for update;
  if not found then
    return json_build_object('erro', 'nao_encontrada');
  end if;

  begin
    update public.sessoes set
      inicio = p_inicio, fim = p_fim, modalidade = p_modalidade, valor = v_valor,
      -- O aviso "remarcou pelo link" vale enquanto o horário for o que o paciente escolheu
      remarcada_pelo_paciente_em = case when s.inicio = p_inicio then remarcada_pelo_paciente_em end
    where id = p_id;
  exception when exclusion_violation then
    return json_build_object('erro', 'ocupado');
  end;

  select * into g from public.pagamentos where sessao_id = p_id for update;
  if found and g.status = 'pendente' then
    if coalesce(v_valor, 0) = 0 then
      delete from public.pagamentos where id = g.id;
      v_cobranca := 'removida';
    else
      -- O vencimento acompanha a data da sessão, a menos que já fosse outro
      select p.fuso into v_fuso from public.profissionais p where p.id = s.profissional_id;
      v_dia_antigo := (s.inicio at time zone v_fuso)::date;
      v_vencimento := case when g.vencimento = v_dia_antigo then (p_inicio at time zone v_fuso)::date else g.vencimento end;
      if (g.valor, g.vencimento) is distinct from (v_valor, v_vencimento) then
        update public.pagamentos set valor = v_valor, vencimento = v_vencimento where id = g.id;
        v_cobranca := 'atualizada';
      end if;
    end if;
  elsif found and s.valor is distinct from v_valor and g.valor is distinct from v_valor then
    v_cobranca := 'paga';
  end if;

  return json_build_object('ok', true, 'cobranca', v_cobranca);
end $$;

-- ---------------------------------------------------------------
-- Muda a situação da sessão e a cobrança junto:
--   realizada             cria a cobrança pendente, uma vez só, se a sessão tem valor
--   cancelada             remove a pendente
--   realizada -> agendada remove a pendente: é o desfazer de "realizada", e ela volta quando
--                         a sessão for realizada. Sem isso o paciente aparece devendo o que não houve.
--   realizada -> faltou   mantém: cobrar a falta é decisão da psicóloga
-- Cobrança paga nunca é apagada. "cobranca": 'criada', 'removida', 'mantida', 'paga' ou null.
-- ---------------------------------------------------------------
create function public.mudar_status_sessao(p_id uuid, p_status text) returns json
language plpgsql security invoker set search_path = '' as $$
declare
  s public.sessoes;
  v_cobranca text;
begin
  if p_status is null or p_status not in ('agendada', 'realizada', 'faltou', 'cancelada') then
    return json_build_object('erro', 'dados');
  end if;

  select * into s from public.sessoes where id = p_id for update;
  if not found then
    return json_build_object('erro', 'nao_encontrada');
  end if;

  begin
    update public.sessoes set
      status = p_status,
      -- Sessão de volta à agenda não carrega mais o aviso "cancelou pelo link"
      cancelada_pelo_paciente_em = case when p_status = 'cancelada' then cancelada_pelo_paciente_em end
    where id = p_id;
  exception when exclusion_violation then
    return json_build_object('erro', 'ocupado');
  end;

  if p_status = 'realizada' and s.valor > 0 then
    insert into public.pagamentos (paciente_id, sessao_id, valor, vencimento)
    select s.paciente_id, s.id, s.valor, (s.inicio at time zone p.fuso)::date
    from public.profissionais p where p.id = s.profissional_id
    on conflict (sessao_id) do nothing;
    if found then
      v_cobranca := 'criada';
    end if;
  elsif p_status = 'cancelada' or (p_status = 'agendada' and s.status = 'realizada') then
    delete from public.pagamentos where sessao_id = p_id and status = 'pendente';
    if found then
      v_cobranca := 'removida';
    end if;
  end if;

  if v_cobranca is null then
    select case g.status when 'pago' then 'paga' else 'mantida' end into v_cobranca
    from public.pagamentos g where g.sessao_id = p_id;
  end if;

  return json_build_object('ok', true, 'cobranca', v_cobranca);
end $$;

revoke all on function public.criar_sessoes(uuid, text, timestamptz[], int, text, numeric) from public, anon;
revoke all on function public.alterar_sessao(uuid, timestamptz, timestamptz, text, numeric) from public, anon;
revoke all on function public.mudar_status_sessao(uuid, text) from public, anon;
grant execute on function public.criar_sessoes(uuid, text, timestamptz[], int, text, numeric) to authenticated;
grant execute on function public.alterar_sessao(uuid, timestamptz, timestamptz, text, numeric) to authenticated;
grant execute on function public.mudar_status_sessao(uuid, text) to authenticated;
