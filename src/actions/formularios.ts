"use server";

// Formulários do Pro, do lado da profissional: modelos, envio e cancelamento.
// Quem confere o plano é o banco (42501): assim uma falha ao ler o plano não vira "seu plano é o Grátis".
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sessao } from "@/lib/auth";
import type { Json } from "@/lib/database.types";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";
import { MODELOS_FORM, ehBaseForm, lerPerguntas } from "@/lib/formularios";
import { texto } from "@/lib/formato";
import { ERRO_PRO, semPermissao } from "@/lib/pro";

// chave: "novo", um modelo pronto ("anamnese-adulto") ou o id de um modelo dela
export async function salvarModeloFormulario(chave: string, _: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const titulo = texto(fd, "titulo", 120);
  if (!titulo) return falha("Digite o título.");
  const introducao = String(fd.get("introducao") ?? "").replace(/\r\n/g, "\n").trim();
  if (introducao.length > 1000) return falha("A apresentação passou do limite de mil caracteres.");
  const lidas = lerPerguntas(String(fd.get("perguntas") ?? ""));
  if ("erro" in lidas) return falha(lidas.erro);
  const dados = { titulo, introducao: introducao || null, perguntas: lidas.perguntas as unknown as Json };

  let error;
  if (chave === "novo") {
    ({ error } = await supabase.from("modelos_formulario").insert(dados));
  } else {
    const base = ehBaseForm(chave) ? chave : null;
    const alterado = await supabase.from("modelos_formulario").update(dados).eq(base ? "base" : "id", chave).select("id");
    error = alterado.error;
    if (!error && !alterado.data?.length) {
      if (!base) return falha("Esse modelo não existe mais.");
      ({ error } = await supabase.from("modelos_formulario").insert({ ...dados, base }));
    }
  }
  if (error) {
    console.error("formularios.modelo", error.code);
    return falha(semPermissao(error.code) ? ERRO_PRO : ERRO_GERAL);
  }
  revalidatePath("/app/modelos", "layout");
  redirect("/app/modelos");
}

export async function apagarModeloFormulario(chave: string, _: Estado): Promise<Estado> {
  const { supabase } = await sessao();
  const { error } = await supabase
    .from("modelos_formulario")
    .delete()
    .eq(ehBaseForm(chave) ? "base" : "id", chave);
  if (error) {
    console.error("formularios.apagarModelo", error.code);
    return falha(ERRO_GERAL);
  }
  revalidatePath("/app/modelos", "layout");
  redirect("/app/modelos");
}

// Cria o link do paciente com uma cópia das perguntas de agora
export async function enviarFormulario(pacienteId: string, _: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const chave = String(fd.get("modelo") ?? "");
  const base = ehBaseForm(chave) ? chave : null;

  const { data: dela, error: erroLer } = await supabase
    .from("modelos_formulario")
    .select("titulo, introducao, perguntas")
    .eq(base ? "base" : "id", chave)
    .maybeSingle();
  if (erroLer && erroLer.code !== "22P02") {
    console.error("formularios.lerModelo", erroLer.code);
    return falha(ERRO_GERAL);
  }
  const pronto = base ? MODELOS_FORM[base] : null;
  const modelo = dela ?? (pronto && { ...pronto, perguntas: pronto.perguntas as unknown as Json });
  if (!modelo) return falha("Escolha um formulário.");

  const { error } = await supabase.from("formularios").insert({
    paciente_id: pacienteId,
    titulo: modelo.titulo,
    introducao: modelo.introducao,
    perguntas: modelo.perguntas,
  });
  if (error) {
    console.error("formularios.enviar", error.code);
    return falha(semPermissao(error.code) ? ERRO_PRO : ERRO_GERAL);
  }
  revalidatePath(`/app/pacientes/${pacienteId}`);
  return sucesso("Link criado. Agora mande para o paciente.");
}

export async function cancelarFormulario(id: string, pacienteId: string, _: Estado): Promise<Estado> {
  const { supabase } = await sessao();
  const { data, error } = await supabase
    .from("formularios")
    .update({ cancelado_em: new Date().toISOString() })
    .eq("id", id)
    .is("respondido_em", null)
    .is("cancelado_em", null)
    .select("id");
  if (error) {
    console.error("formularios.cancelar", error.code);
    return falha(ERRO_GERAL);
  }
  revalidatePath(`/app/pacientes/${pacienteId}`);
  if (!data.length) return falha("O paciente já respondeu ou o link já estava cancelado.");
  return sucesso("Link cancelado.");
}
