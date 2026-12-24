-- Feedback de quem usa o sistema (botão "Feedback" no topo das telas).
-- Quem está logada só envia: não lê, não altera e não apaga. A leitura é pelo painel do Supabase.
create table public.feedbacks (
  id bigint generated always as identity primary key,
  profissional_id uuid not null default auth.uid() references public.profissionais (id) on delete cascade,
  tipo text not null check (tipo in ('problema', 'ideia', 'duvida', 'elogio')),
  mensagem text not null check (char_length(mensagem) between 1 and 4000),
  pagina text check (char_length(pagina) <= 200),
  criado_em timestamptz not null default now()
);
create index feedbacks_profissional on public.feedbacks (profissional_id);

alter table public.feedbacks enable row level security;
revoke all on public.feedbacks from anon, authenticated;
grant insert (tipo, mensagem, pagina) on public.feedbacks to authenticated;

create policy "dona envia" on public.feedbacks for insert to authenticated
  with check (profissional_id = (select auth.uid()));
