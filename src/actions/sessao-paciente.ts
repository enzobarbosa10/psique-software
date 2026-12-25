"use server";

// O paciente cancela ou remarca pelo link da sessão, sem conta. Quem confere token, prazo e
// horário é o banco. O token nunca vai para os logs.
import { revalidatePath } from "next/cache";
import { falha, sucesso, type Estado } from "@/lib/estado";
import { createPublicClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/database.types";

const ERROS: Record<string, string> = {
  indisponivel: "Esta sessão não pode mais ser alterada pelo link. Fale direto com o consultório.",
  prazo: "O prazo para mudar pelo link já passou. Fale direto com o consultório.",
  horario: "Esse horário não está mais disponível. Escolha outro. Sua sessão continua no horário de antes.",
  ocupado: "Alguém acabou de marcar esse horário. Escolha outro. Sua sessão continua no horário de antes.",
};
const SEM_CONEXAO = "Não conseguimos fazer a mudança agora. Tente de novo em alguns minutos.";
const TOKEN = /^[0-9a-f]{64}$/;

function responder(token: string, onde: string, r: { data: Json | null; error: { code: string } | null }, ok: string): Estado {
  if (r.error) {
    console.error(onde, r.error.code);
    return falha(SEM_CONEXAO);
  }
  // Também depois de uma recusa: a tela mostra a situação e os horários de agora
  revalidatePath(`/sessao/${token}`);
  const dados = r.data as { ok?: boolean; erro?: string } | null;
  return dados?.ok ? sucesso(ok) : falha(ERROS[dados?.erro ?? ""] ?? ERROS.indisponivel);
}

export async function cancelarPeloLink(token: string, _: Estado): Promise<Estado> {
  if (!TOKEN.test(token)) return falha(ERROS.indisponivel);
  const r = await createPublicClient().rpc("cancelar_sessao_publica", { p_token: token });
  return responder(token, "sessao-paciente.cancelar", r, "Sessão cancelada. O consultório já vê o cancelamento na agenda.");
}

export async function remarcarPeloLink(token: string, _: Estado, fd: FormData): Promise<Estado> {
  if (!TOKEN.test(token)) return falha(ERROS.indisponivel);
  const quando = new Date(String(fd.get("inicio") ?? ""));
  if (Number.isNaN(quando.getTime())) return falha("Escolha um horário.");
  const r = await createPublicClient().rpc("remarcar_sessao_publica", { p_token: token, p_inicio: quando.toISOString() });
  return responder(token, "sessao-paciente.remarcar", r, "Sessão remarcada. Este link continua valendo para o novo horário.");
}
