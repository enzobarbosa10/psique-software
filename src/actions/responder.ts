"use server";

// O paciente responde pelo link, sem conta. Quem confere tudo e grava uma única vez é a
// função responder_formulario do banco. Respostas nunca vão para os logs.
import { falha, sucesso } from "@/lib/estado";
import { ERRO_ENVIO, MAX_RESPOSTA, comoPerguntas, type EstadoResposta, type Respostas } from "@/lib/formularios";
import { createPublicClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/database.types";

const FECHADO = "Este link não aceita mais respostas. Peça um novo ao consultório.";
const ACEITE = "Para enviar, confirme que concorda com o uso das respostas.";
const ERROS: Record<string, string> = {
  fechado: FECHADO,
  // Também aparece quando a internet caiu logo depois de um envio que deu certo
  respondido: "As respostas deste formulário já chegaram ao consultório. Não precisa enviar de novo.",
  aceite: ACEITE,
  dados: "Confira as respostas e tente de novo.",
};

export async function responder(token: string, _: EstadoResposta, fd: FormData): Promise<EstadoResposta> {
  const supabase = createPublicClient();
  const { data: aberto, error: erroLer } = await supabase.rpc("formulario_publico", { p_token: token });
  if (erroLer) {
    console.error("responder.ler", erroLer.code);
    return falha(ERRO_ENVIO);
  }
  const f = aberto as { estado: string; perguntas?: Json } | null;
  if (f?.estado !== "aberto") return falha(f?.estado === "respondido" ? ERROS.respondido : FECHADO);

  const respostas: Respostas = {};
  const campos: Record<string, string> = {};
  const numeros: number[] = [];
  for (const [i, q] of comoPerguntas(f.perguntas ?? []).entries()) {
    const campo = `r_${q.id}`;
    if (q.tipo === "varias") {
      const marcadas = fd.getAll(campo).map(String);
      if (marcadas.length) respostas[q.id] = marcadas;
    } else {
      const r = String(fd.get(campo) ?? "").replace(/\r\n/g, "\n").trim();
      if (r.length > MAX_RESPOSTA) campos[campo] = `Passou de ${MAX_RESPOSTA} caracteres. Encurte um pouco.`;
      if (r) respostas[q.id] = r;
    }
    if (q.obrigatoria && !respostas[q.id])
      campos[campo] = q.opcoes.length ? "Escolha uma opção para enviar." : "Responda esta pergunta para enviar.";
    if (campos[campo]) numeros.push(i + 1);
  }
  const semAceite = !fd.get("aceite");
  if (semAceite) campos.aceite = ACEITE;
  if (numeros.length) {
    const quais = numeros.length === 1 ? `a pergunta ${numeros[0]}` : `as perguntas ${numeros.slice(0, -1).join(", ")} e ${numeros.at(-1)}`;
    return { ...falha(`Ainda não enviamos. Confira ${quais}${semAceite ? " e o aceite" : ""}.`), campos };
  }
  if (semAceite) return { ...falha(ACEITE), campos };

  const { data, error } = await supabase.rpc("responder_formulario", {
    p_token: token,
    p_respostas: respostas,
    p_aceite: true,
  });
  if (error) {
    console.error("responder.gravar", error.code);
    return falha(ERRO_ENVIO);
  }
  const r = data as { ok?: boolean; erro?: string } | null;
  if (!r?.ok) return falha(ERROS[r?.erro ?? ""] ?? ERROS.dados);
  return sucesso("Respostas enviadas");
}
