"use server";

// Documentos do Pro: modelos editáveis e documentos emitidos. O texto nunca vai para os logs.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { perfil, sessao } from "@/lib/auth";
import { dataValida, hoje } from "@/lib/datas";
import { campoDesconhecido, ehBaseDoc, faltando } from "@/lib/documentos";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";
import { texto } from "@/lib/formato";
import { ERRO_PRO, semPermissao, semPro } from "@/lib/pro";

const LIMITE = 10_000;

function lerTexto(fd: FormData) {
  const titulo = texto(fd, "titulo", 120);
  const corpo = String(fd.get("corpo") ?? "").replace(/\r\n/g, "\n").trim();
  if (!titulo) return { erro: "Digite o título." };
  if (!corpo) return { erro: "Escreva o texto do documento." };
  if (corpo.length > LIMITE) return { erro: "O texto passou do limite de 10 mil caracteres." };
  return { dados: { titulo, corpo } };
}

// chave: "novo", um modelo pronto ("recibo", "declaracao") ou o id de um modelo dela
export async function salvarModeloDocumento(chave: string, _: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const barrado = await semPro();
  if (barrado) return falha(barrado);
  const lido = lerTexto(fd);
  if (!lido.dados) return falha(lido.erro);
  const errado = campoDesconhecido(lido.dados.corpo);
  if (errado) return falha(`Não conheço o campo ${errado}. Use um da lista, escrito do mesmo jeito.`);

  const tabela = supabase.from("modelos_documento");
  let error;
  if (chave === "novo") {
    ({ error } = await tabela.insert(lido.dados));
  } else {
    const base = ehBaseDoc(chave) ? chave : null;
    const alterado = await tabela.update(lido.dados).eq(base ? "base" : "id", chave).select("id");
    error = alterado.error;
    if (!error && !alterado.data?.length) {
      if (!base) return falha("Esse modelo não existe mais.");
      ({ error } = await supabase.from("modelos_documento").insert({ ...lido.dados, base }));
    }
  }
  if (error) {
    console.error("documentos.modelo", error.code);
    return falha(semPermissao(error.code) ? ERRO_PRO : ERRO_GERAL);
  }
  revalidatePath("/app/modelos", "layout");
  redirect("/app/modelos");
}

// Num modelo pronto, apagar a versão dela traz de volta o texto original
export async function apagarModeloDocumento(chave: string, _: Estado): Promise<Estado> {
  const { supabase } = await sessao();
  const { error } = await supabase
    .from("modelos_documento")
    .delete()
    .eq(ehBaseDoc(chave) ? "base" : "id", chave);
  if (error) {
    console.error("documentos.apagarModelo", error.code);
    return falha(ERRO_GERAL);
  }
  revalidatePath("/app/modelos", "layout");
  redirect("/app/modelos");
}

export async function emitirDocumento(
  pacienteId: string,
  sessaoId: string | null,
  _: Estado,
  fd: FormData,
): Promise<Estado> {
  const { supabase } = await sessao();
  const eu = await perfil();
  const barrado = await semPro();
  if (barrado) return falha(barrado);
  const lido = lerTexto(fd);
  if (!lido.dados) return falha(lido.erro);
  const falta = faltando(lido.dados.corpo);
  if (falta) return falha(`Falta preencher ${falta} no texto.`);
  const emitidoEm = String(fd.get("emitido_em") ?? "") || hoje(eu.fuso);
  if (!dataValida(emitidoEm)) return falha("Confira a data do documento.");
  if (!eu.nome.trim()) return falha("Preencha seu nome em Ajustes antes de emitir: ele assina o documento.");

  const { data, error } = await supabase
    .from("documentos")
    .insert({
      ...lido.dados,
      paciente_id: pacienteId,
      sessao_id: sessaoId,
      assinante_nome: eu.nome,
      assinante_crp: eu.crp,
      emitido_em: emitidoEm,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("documentos.emitir", error?.code);
    return falha(semPermissao(error?.code) ? ERRO_PRO : ERRO_GERAL);
  }
  revalidatePath(`/app/pacientes/${pacienteId}`);
  if (sessaoId) revalidatePath(`/app/sessoes/${sessaoId}`);
  redirect(`/app/documentos/${data.id}`);
}

export async function cancelarDocumento(id: string, pacienteId: string, _: Estado): Promise<Estado> {
  const { supabase } = await sessao();
  const { data, error } = await supabase
    .from("documentos")
    .update({ cancelado_em: new Date().toISOString() })
    .eq("id", id)
    .is("cancelado_em", null)
    .select("id");
  if (error) {
    console.error("documentos.cancelar", error.code);
    return falha(ERRO_GERAL);
  }
  if (!data.length) return falha("Este documento já estava cancelado. Recarregue a página para ver.");
  revalidatePath(`/app/documentos/${id}`);
  revalidatePath(`/app/pacientes/${pacienteId}`);
  revalidatePath("/app/sessoes", "layout");
  return sucesso("Documento cancelado.");
}
