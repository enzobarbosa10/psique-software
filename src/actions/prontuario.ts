"use server";

// Prontuário: registros de cada sessão ou avulsos, e os rascunhos do que está sendo digitado.
// O conteúdo nunca vai para os logs. Estas ações não mandam para /login quando o acesso expira:
// sair da tela apagaria o texto digitado, então devolvem o aviso e a tela continua como está.
import { revalidatePath } from "next/cache";
import { dataValida, hoje } from "@/lib/datas";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";
import { createClient } from "@/lib/supabase/server";

const LIMITE = 50000;
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const ID = new RegExp(`^${UUID}$`, "i");
const CHAVE = new RegExp(`^(paciente|sessao|registro):${UUID}$`, "i");
const EXPIROU =
  "Seu acesso expirou, mas o texto continua nesta tela. Entre de novo em outra aba, volte aqui e salve.";

type Banco = Awaited<ReturnType<typeof createClient>>;
export type RegistroAtual = { conteudo: string; data: string; atualizado_em: string };
export type RascunhoAtual = { conteudo: string; atualizado_em: string };
export type EstadoRegistro = Estado & {
  expirou?: boolean;
  // O registro mudou depois que a tela foi aberta: nada foi gravado, e aqui está como ele ficou
  conflito?: RegistroAtual;
  salvo?: RegistroAtual;
  // Hora do rascunho já apagado. Sem ela, o rascunho ainda precisa ser apagado.
  token?: string;
};
export type RespostaRascunho = {
  token?: string;
  outro?: RascunhoAtual;
  conflito?: RegistroAtual;
  expirou?: boolean;
  erro?: boolean;
};

async function conta() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ? supabase : null;
}

// O navegador manda "\r\n" nos formulários; no banco fica sempre "\n"
const linhas = (s: string) => s.replace(/\r\n?/g, "\n");
const texto = (fd: FormData, campo: string) => String(fd.get(campo) ?? "");

async function lerRegistro(supabase: Banco, fd: FormData) {
  const conteudo = linhas(texto(fd, "conteudo")).trim();
  if (!conteudo) return { erro: "Escreva o registro antes de salvar." };
  if (conteudo.length > LIMITE) return { erro: "O registro passou do limite de 50 mil caracteres. Divida em dois." };
  let data = texto(fd, "data");
  if (!data) {
    const { data: eu, error } = await supabase.from("profissionais").select("fuso").single();
    if (error) {
      console.error("registros.fuso", error.code);
      return { erro: ERRO_GERAL };
    }
    data = hoje(eu.fuso);
  }
  if (!dataValida(data)) return { erro: "Confira a data do registro." };
  return { dados: { conteudo, data } };
}

// Grava só se o rascunho do banco ainda é o último que esta tela viu; senão devolve o outro.
async function gravarRascunho(
  supabase: Banco,
  chave: string,
  conteudo: string,
  token: string | null,
): Promise<RespostaRascunho> {
  const { data, error } = token
    ? await supabase
        .from("rascunhos")
        .update({ conteudo })
        .eq("chave", chave)
        .eq("atualizado_em", token)
        .select("atualizado_em")
        .maybeSingle()
    : await supabase.from("rascunhos").insert({ chave, conteudo }).select("atualizado_em").single();
  if (error && error.code !== "23505") {
    console.error("rascunhos.gravar", error.code);
    return { erro: true };
  }
  if (data) return { token: data.atualizado_em };

  const { data: outro, error: erroLeitura } = await supabase
    .from("rascunhos")
    .select("conteudo, atualizado_em")
    .eq("chave", chave)
    .maybeSingle();
  if (erroLeitura) console.error("rascunhos.conferir", erroLeitura.code);
  if (outro) return { outro };
  return !erroLeitura && token ? gravarRascunho(supabase, chave, conteudo, null) : { erro: true };
}

// Depois de salvar o registro, esvazia o rascunho dele. O de outra aba, com texto diferente, fica.
async function apagarRascunho(supabase: Banco, fd: FormData, salvo: string) {
  const chave = texto(fd, "chave");
  if (!CHAVE.test(chave)) return undefined;
  const r = await gravarRascunho(supabase, chave, "", texto(fd, "token") || null);
  if (!r.outro) return r.token;
  if (!r.outro.conteudo) return r.outro.atualizado_em;
  if (!salvo.includes(r.outro.conteudo.trim())) return undefined;
  return (await gravarRascunho(supabase, chave, "", r.outro.atualizado_em)).token;
}

export async function salvarRegistro(
  pacienteId: string,
  sessaoId: string | null,
  _: Estado,
  fd: FormData,
): Promise<EstadoRegistro> {
  const supabase = await conta();
  if (!supabase) return { ...falha(EXPIROU), expirou: true };
  const lido = await lerRegistro(supabase, fd);
  if (!lido.dados) return falha(lido.erro);

  // O código do registro nasce na tela: se a resposta se perder e ela tentar de novo, não duplica
  const id = ID.test(texto(fd, "id")) ? texto(fd, "id") : undefined;
  let { data: gravado, error } = await supabase
    .from("registros")
    .insert({ ...(id && { id }), ...lido.dados, paciente_id: pacienteId, sessao_id: sessaoId })
    .select("conteudo, data, atualizado_em")
    .single();
  if (error?.code === "23505" && id) {
    ({ data: gravado, error } = await supabase
      .from("registros")
      .update(lido.dados)
      .eq("id", id)
      .eq("paciente_id", pacienteId)
      .select("conteudo, data, atualizado_em")
      .single());
  }
  if (error || !gravado) {
    console.error("registros.criar", error?.code);
    return falha(ERRO_GERAL);
  }
  const token = await apagarRascunho(supabase, fd, lido.dados.conteudo);
  revalidatePath(`/app/pacientes/${pacienteId}`);
  if (sessaoId) revalidatePath(`/app/sessoes/${sessaoId}`);
  return { ...sucesso("Registro salvo no prontuário."), salvo: gravado, token };
}

export async function editarRegistro(
  pacienteId: string,
  id: string,
  _: Estado,
  fd: FormData,
): Promise<EstadoRegistro> {
  const supabase = await conta();
  if (!supabase) return { ...falha(EXPIROU), expirou: true };
  const lido = await lerRegistro(supabase, fd);
  if (!lido.dados) return falha(lido.erro);
  const versao = texto(fd, "versao");
  if (!versao) return falha("Não foi possível conferir a versão deste registro. Copie o texto e recarregue a página.");

  // A conferência está na própria condição: se outra aba salvou antes, nenhuma linha é alterada.
  // "versao" é o texto exato que veio do banco, com os microssegundos que um Date perderia.
  const { data, error } = await supabase
    .from("registros")
    .update(lido.dados)
    .eq("id", id)
    .eq("atualizado_em", versao)
    .select("conteudo, data, atualizado_em")
    .maybeSingle();
  if (error) {
    console.error("registros.editar", error.code);
    return falha(ERRO_GERAL);
  }
  let salvo: RegistroAtual | null = data;
  if (!salvo) {
    const { data: atual, error: erroLeitura } = await supabase
      .from("registros")
      .select("conteudo, data, atualizado_em")
      .eq("id", id)
      .maybeSingle();
    if (erroLeitura) {
      console.error("registros.conferir", erroLeitura.code);
      return falha(ERRO_GERAL);
    }
    if (!atual) return falha("Este registro não foi encontrado nesta conta. Copie o texto antes de sair.");
    // Igual ao que ela mandou: a gravação anterior deu certo e só a resposta se perdeu
    if (linhas(atual.conteudo) !== lido.dados.conteudo || atual.data !== lido.dados.data) {
      return { vez: Date.now(), conflito: atual };
    }
    salvo = atual;
  }
  const token = await apagarRascunho(supabase, fd, lido.dados.conteudo);
  revalidatePath(`/app/pacientes/${pacienteId}`);
  revalidatePath(`/app/pacientes/${pacienteId}/registros/${id}`);
  revalidatePath("/app/sessoes/[id]", "page");
  return { ...sucesso("Alterações salvas."), salvo, token };
}

// ---------- Rascunhos ----------

export async function lerRascunho(
  chave: string,
): Promise<{ rascunho?: RascunhoAtual | null; expirou?: boolean; erro?: boolean }> {
  if (!CHAVE.test(chave)) return { erro: true };
  const supabase = await conta();
  if (!supabase) return { expirou: true };
  const { data, error } = await supabase
    .from("rascunhos")
    .select("conteudo, atualizado_em")
    .eq("chave", chave)
    .maybeSingle();
  if (error) {
    console.error("rascunhos.ler", error.code);
    return { erro: true };
  }
  return { rascunho: data };
}

// conteudo vazio apaga o texto guardado. token: hora do último rascunho visto por esta tela.
// versao: em edição, a versão do registro que está aberta. Se ela já mudou, avisa na hora.
export async function salvarRascunho(
  chave: string,
  conteudo: string,
  token: string | null,
  versao: string | null,
): Promise<RespostaRascunho> {
  if (!CHAVE.test(chave) || typeof conteudo !== "string") return { erro: true };
  const limpo = linhas(conteudo);
  if (limpo.length > LIMITE) return { erro: true };
  const supabase = await conta();
  if (!supabase) return { expirou: true };

  if (versao && limpo && chave.startsWith("registro:")) {
    const id = chave.slice("registro:".length);
    const { data: mudou, error } = await supabase
      .from("registros")
      .select("conteudo, data, atualizado_em")
      .eq("id", id)
      .neq("atualizado_em", versao)
      .maybeSingle();
    if (error) {
      console.error("rascunhos.versao", error.code);
      return { erro: true };
    }
    if (mudou) return { conflito: mudou };
  }
  return gravarRascunho(supabase, chave, limpo, token);
}

// ---------- Versões anteriores ----------

export async function lerVersao(id: number): Promise<{ conteudo?: string; erro?: string }> {
  const supabase = await conta();
  if (!supabase) return { erro: "Seu acesso expirou. Entre de novo para ver esta versão." };
  const { data, error } = await supabase.from("registros_versoes").select("conteudo").eq("id", id).maybeSingle();
  if (error) console.error("versoes.ler", error.code);
  if (!data) return { erro: "Não foi possível abrir esta versão. Tente de novo." };
  return { conteudo: data.conteudo };
}
