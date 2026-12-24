"use server";

// Feedback: grava no banco e avisa por e-mail quem administra. O e-mail não leva a mensagem,
// só avisa que ela chegou: o texto fica no banco. Se o aviso falhar, o feedback já está salvo.
import { after } from "next/server";
import { perfil, sessao } from "@/lib/auth";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";
import { texto, TIPOS_FEEDBACK } from "@/lib/formato";
import { SITE } from "@/config/site";

export async function enviarFeedback(pagina: string | null, _: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const eu = await perfil();
  const tipo = String(fd.get("tipo") ?? "");
  const mensagem = texto(fd, "mensagem", 4000);
  if (!Object.hasOwn(TIPOS_FEEDBACK, tipo)) return falha("Escolha o tipo de feedback.");
  if (!mensagem) return falha("Escreva sua mensagem antes de enviar.");

  const { error } = await supabase
    .from("feedbacks")
    .insert({ tipo, mensagem, pagina: pagina?.slice(0, 200) || null });
  if (error) {
    console.error("feedback.criar", error.code);
    return falha(ERRO_GERAL);
  }
  after(() => avisar(TIPOS_FEEDBACK[tipo], eu.nome));
  return sucesso("Feedback enviado. Obrigado por ajudar!");
}

async function avisar(tipo: string, nome: string) {
  const chave = process.env.RESEND_API_KEY;
  const para = process.env.FEEDBACK_EMAIL;
  if (!chave || !para) {
    console.warn("feedback.aviso: faltam RESEND_API_KEY e FEEDBACK_EMAIL, feedback salvo sem aviso.");
    return;
  }
  // "https://abc.supabase.co" -> "abc"
  const projeto = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://x.supabase.co").hostname.split(".")[0];
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        // Remetente de teste do Resend: só entrega para o e-mail dono da conta do Resend
        from: `${SITE.name} <onboarding@resend.dev>`,
        to: [para],
        subject: `Novo feedback no ${SITE.name}: ${tipo}`,
        text: `${nome || "Alguém"} enviou um feedback (${tipo}).\n\nLeia na tabela "feedbacks":\nhttps://supabase.com/dashboard/project/${projeto}/editor`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error(`feedback.aviso: o Resend respondeu ${res.status}.`);
  } catch {
    console.error("feedback.aviso: sem resposta do Resend.");
  }
}
