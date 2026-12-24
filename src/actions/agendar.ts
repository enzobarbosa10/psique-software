"use server";

// Agendamento pelo link público. Quem chama não tem conta: tudo passa pela função
// agendar_publico do banco, que confere horário, conflito e limites de novo.
import { revalidatePath } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";
import { diaLongo, noFuso } from "@/lib/datas";
import { falha, sucesso, type Estado } from "@/lib/estado";
import { soDigitos, texto } from "@/lib/formato";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ERROS: Record<string, string> = {
  indisponivel: "Este link não está aceitando agendamentos agora.",
  dados: "Confira seu nome e o telefone com DDD.",
  horario: "Esse horário não está mais disponível. Escolha outro.",
  ocupado: "Alguém acabou de marcar esse horário. Escolha outro.",
  limite: "Você já tem sessões marcadas por este link. Para marcar mais, fale direto com o consultório.",
};

export async function agendar(slug: string, fuso: string, _: Estado, fd: FormData): Promise<Estado> {
  const inicio = String(fd.get("inicio") ?? "");
  const nome = texto(fd, "nome", 120);
  const telefone = texto(fd, "telefone", 30);
  const email = texto(fd, "email", 254).toLowerCase();
  const modalidade = String(fd.get("modalidade") ?? "");
  const quando = new Date(inicio);

  if (!inicio || Number.isNaN(quando.getTime())) return falha("Escolha um horário.");
  if (nome.length < 2) return falha("Digite seu nome.");
  if (soDigitos(telefone).length < 10) return falha("Digite o telefone com DDD, como (11) 98888-7777.");
  if (email && !EMAIL.test(email)) return falha("Confira o e-mail ou deixe em branco.");
  if (!fd.get("aceite")) return falha("Para marcar, confirme que leu como seus dados são usados.");

  const l = noFuso(quando, fuso);
  const confirmado = sucesso(`${diaLongo(l.data)}, às ${l.hora}`);
  // Campo escondido: pessoas não veem, robôs preenchem. Finge que deu certo e não grava.
  if (fd.get("site")) return confirmado;

  const { data, error } = await createPublicClient().rpc("agendar_publico", {
    p_slug: slug,
    p_inicio: quando.toISOString(),
    p_nome: nome,
    p_telefone: telefone,
    p_email: email,
    p_modalidade: modalidade,
  });
  if (error) {
    console.error("agendar.publico", error.code);
    return falha("Não conseguimos marcar agora. Tente de novo em alguns minutos.");
  }
  const resposta = data as { ok?: boolean; erro?: string } | null;
  if (!resposta?.ok) return falha(ERROS[resposta?.erro ?? ""] ?? ERROS.horario);

  revalidatePath(`/agendar/${slug}`);
  return confirmado;
}
