"use server";

// Prontuário: registros de cada sessão ou avulsos. O conteúdo nunca vai para os logs.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { perfil, sessao } from "@/lib/auth";
import { dataValida, hoje } from "@/lib/datas";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";

const LIMITE = 50000;

function lerRegistro(fd: FormData, fuso: string) {
  const conteudo = String(fd.get("conteudo") ?? "").trim();
  const data = String(fd.get("data") ?? "") || hoje(fuso);
  if (!conteudo) return { erro: "Escreva o registro antes de salvar." };
  if (conteudo.length > LIMITE) return { erro: "O registro passou do limite de 50 mil caracteres. Divida em dois." };
  if (!dataValida(data)) return { erro: "Confira a data do registro." };
  return { dados: { conteudo, data } };
}

export async function salvarRegistro(
  pacienteId: string,
  sessaoId: string | null,
  _: Estado,
  fd: FormData,
): Promise<Estado> {
  const { supabase } = await sessao();
  const eu = await perfil();
  const lido = lerRegistro(fd, eu.fuso);
  if (!lido.dados) return falha(lido.erro);

  const { error } = await supabase
    .from("registros")
    .insert({ ...lido.dados, paciente_id: pacienteId, sessao_id: sessaoId });
  if (error) {
    console.error("registros.criar", error.code);
    return falha(ERRO_GERAL);
  }
  revalidatePath(`/app/pacientes/${pacienteId}`);
  if (sessaoId) revalidatePath(`/app/sessoes/${sessaoId}`);
  return sucesso("Registro salvo no prontuário.");
}

export async function editarRegistro(id: string, voltar: string, _: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const eu = await perfil();
  const lido = lerRegistro(fd, eu.fuso);
  if (!lido.dados) return falha(lido.erro);

  const { error } = await supabase.from("registros").update(lido.dados).eq("id", id);
  if (error) {
    console.error("registros.editar", error.code);
    return falha(ERRO_GERAL);
  }
  const destino = voltar.startsWith("/app/") ? voltar : "/app/pacientes";
  revalidatePath(destino);
  redirect(destino);
}
