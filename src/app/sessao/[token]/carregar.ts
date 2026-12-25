import "server-only";
// Lê a sessão pelo token do link. null = o link não existe.
import type { Agenda } from "@/components/agendar/dias";
import { createPublicClient } from "@/lib/supabase/server";

export type SessaoPublica = {
  estado: "marcada" | "cancelada" | "encerrada";
  profissional: string;
  crp: string | null;
  inicio: string;
  fim: string;
  fuso: string;
  modalidade: string;
  pode_alterar: boolean;
  agenda: Agenda | null; // null quando o link de agendamento está desligado
};

export async function carregarSessao(token: string) {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const { data, error } = await createPublicClient().rpc("sessao_publica", { p_token: token });
  if (error) {
    console.error("sessao-paciente.ler", error.code);
    throw new Error("Não foi possível carregar a sessão.");
  }
  return data as SessaoPublica | null;
}
