-- Paciente com sessões, registros ou pagamentos continua sem poder ser apagado sozinho,
-- mas excluir a conta inteira (auth.users) apaga tudo de uma vez. "no action" confere no fim
-- do comando, depois das exclusões em cascata; "restrict" conferia no meio e travava.
alter table public.sessoes drop constraint sessoes_paciente_id_profissional_id_fkey,
  add constraint sessoes_paciente_id_profissional_id_fkey foreign key (paciente_id, profissional_id)
  references public.pacientes (id, profissional_id) on delete no action;

alter table public.registros drop constraint registros_paciente_id_profissional_id_fkey,
  add constraint registros_paciente_id_profissional_id_fkey foreign key (paciente_id, profissional_id)
  references public.pacientes (id, profissional_id) on delete no action;

alter table public.pagamentos drop constraint pagamentos_paciente_id_profissional_id_fkey,
  add constraint pagamentos_paciente_id_profissional_id_fkey foreign key (paciente_id, profissional_id)
  references public.pacientes (id, profissional_id) on delete no action;
