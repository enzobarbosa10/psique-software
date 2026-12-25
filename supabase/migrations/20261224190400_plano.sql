-- Plano: separa o que foi pago do que foi cortesia, guarda o histórico, registra quem quer
-- assinar e impede desfazer o cancelamento de documentos e formulários.
-- Só acrescenta: as contas que já estão em "assinaturas" continuam como estão.

-- ---------------------------------------------------------------
-- Origem: 'assinatura' é o que foi pago; 'cortesia' é o que foi liberado sem cobrar.
-- valor: total recebido na última liberação paga, pelo período inteiro. Vazio nas liberações
-- feitas antes desta migração, porque naquela época não se registrava pagamento.
-- ---------------------------------------------------------------
alter table public.assinaturas
  drop constraint assinaturas_origem_check,
  add constraint assinaturas_origem_check check (origem in ('teste', 'assinatura', 'cortesia')),
  add column valor numeric(10, 2) check (valor > 0);

-- ---------------------------------------------------------------
-- Histórico. Uma linha por mudança de plano. A dona só lê; quem grava é o trigger.
-- pro_ate = até quando o Pro ficou valendo depois da mudança.
-- ---------------------------------------------------------------
create table public.assinatura_eventos (
  id bigint generated always as identity primary key,
  profissional_id uuid not null references public.profissionais (id) on delete cascade,
  tipo text not null check (tipo in ('teste', 'assinatura', 'cortesia', 'gratis')),
  pro_ate timestamptz,
  valor numeric(10, 2) check (valor > 0),
  criado_em timestamptz not null default now(),
  check (valor is null or tipo = 'assinatura')
);
create index assinatura_eventos_profissional on public.assinatura_eventos (profissional_id, id);

alter table public.assinatura_eventos enable row level security;
revoke all on public.assinatura_eventos from anon, authenticated;
grant select on public.assinatura_eventos to authenticated;
grant select on public.assinatura_eventos to service_role;
create policy "dona le" on public.assinatura_eventos for select to authenticated
  using (profissional_id = (select auth.uid()));

-- Contas que já existiam: o teste usado (7 dias, como em iniciar_teste) e a situação de agora
insert into public.assinatura_eventos (profissional_id, tipo, pro_ate, criado_em)
select profissional_id, 'teste', teste_em + interval '7 days', teste_em
from public.assinaturas where teste_em is not null;

insert into public.assinatura_eventos (profissional_id, tipo, pro_ate, criado_em)
select profissional_id, case when pro_ate <= atualizado_em then 'gratis' else origem end, pro_ate, atualizado_em
from public.assinaturas where origem <> 'teste' or pro_ate <= atualizado_em;

-- O que gera evento:
--   teste, assinatura ou cortesia: o Pro ficou valendo com outra data ou outra origem;
--   gratis: o Pro valia e foi encerrado antes do prazo.
-- Não gera: gravar de novo a mesma data e origem, ou encerrar o que já tinha vencido.
-- Vencer sozinho também não: não há gravação, e o pro_ate do último evento já diz quando acabou.
create function public.registrar_assinatura() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  valia boolean := false;
  vale boolean := new.pro_ate > now();
  pagou boolean := new.origem = 'assinatura';
begin
  if tg_op = 'UPDATE' then
    if new.pro_ate = old.pro_ate and new.origem = old.origem then
      return null;
    end if;
    valia := old.pro_ate > now();
    -- Encurtar o prazo é correção, não um novo pagamento
    pagou := pagou and (new.pro_ate > old.pro_ate or old.origem <> 'assinatura');
  end if;
  if vale then
    insert into public.assinatura_eventos (profissional_id, tipo, pro_ate, valor)
    values (new.profissional_id, new.origem, new.pro_ate, case when pagou then new.valor end);
  elsif valia then
    insert into public.assinatura_eventos (profissional_id, tipo, pro_ate)
    values (new.profissional_id, 'gratis', new.pro_ate);
  end if;
  return null;
end $$;
revoke all on function public.registrar_assinatura() from public, anon, authenticated;

create trigger assinaturas_historico after insert or update on public.assinaturas
  for each row execute function public.registrar_assinatura();

-- ---------------------------------------------------------------
-- "Quero assinar": uma linha por conta, sem cobrança. A dona registra e lê, e não apaga.
-- ---------------------------------------------------------------
create table public.interesses_pro (
  profissional_id uuid primary key default auth.uid() references public.profissionais (id) on delete cascade,
  criado_em timestamptz not null default now()
);
alter table public.interesses_pro enable row level security;
revoke all on public.interesses_pro from anon, authenticated;
grant select, insert (profissional_id) on public.interesses_pro to authenticated;
grant select on public.interesses_pro to service_role;
create policy "dona le" on public.interesses_pro for select to authenticated
  using (profissional_id = (select auth.uid()));
create policy "dona registra" on public.interesses_pro for insert to authenticated
  with check (profissional_id = (select auth.uid()));

-- ---------------------------------------------------------------
-- Cancelar não tem volta, nem pela API. A data do cancelamento é a do banco.
-- ---------------------------------------------------------------
create function public.cancelamento_sem_volta() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.cancelado_em is not null then
    raise exception 'O cancelamento não pode ser desfeito.' using errcode = 'check_violation';
  end if;
  new.cancelado_em := now();
  return new;
end $$;
revoke all on function public.cancelamento_sem_volta() from public, anon, authenticated;

create trigger documentos_cancelamento before update on public.documentos
  for each row when (old.cancelado_em is distinct from new.cancelado_em)
  execute function public.cancelamento_sem_volta();
create trigger formularios_cancelamento before update on public.formularios
  for each row when (old.cancelado_em is distinct from new.cancelado_em)
  execute function public.cancelamento_sem_volta();
