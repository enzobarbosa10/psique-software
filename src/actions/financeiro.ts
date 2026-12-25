"use server";

// Financeiro básico: cobranças pendentes, pagamentos recebidos e cobranças avulsas.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { perfil, sessao } from "@/lib/auth";
import { dataValida, hoje, noFuso } from "@/lib/datas";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";
import { FORMAS, lerValor, texto } from "@/lib/formato";

// A cobrança some se a sessão for cancelada enquanto a tela está aberta (até pelo link do paciente)
const SUMIU = "Essa cobrança não existe mais. Recarregue a página para ver a situação atual.";

function atualizar() {
  revalidatePath("/app/financeiro");
  revalidatePath("/app/pacientes", "layout");
  revalidatePath("/app/sessoes", "layout");
}

export async function marcarPago(id: string, _: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const eu = await perfil();
  const forma = String(fd.get("forma") ?? "");
  const pagoEm = String(fd.get("pago_em") ?? "") || hoje(eu.fuso);
  if (!dataValida(pagoEm)) return falha("Confira a data do pagamento.");

  const { data, error } = await supabase
    .from("pagamentos")
    .update({ status: "pago", pago_em: pagoEm, forma: forma in FORMAS ? forma : null })
    .eq("id", id)
    .select("id");
  if (error) {
    console.error("pagamentos.pago", error.code);
    return falha(ERRO_GERAL);
  }
  if (!data.length) return falha(SUMIU);
  atualizar();
  return sucesso("Pagamento registrado.");
}

export async function desfazerPago(id: string, _: Estado): Promise<Estado> {
  const { supabase } = await sessao();
  const { data, error } = await supabase
    .from("pagamentos")
    .update({ status: "pendente", pago_em: null, forma: null })
    .eq("id", id)
    .select("id");
  if (error) {
    console.error("pagamentos.desfazer", error.code);
    return falha(ERRO_GERAL);
  }
  if (!data.length) return falha(SUMIU);
  atualizar();
  return sucesso("Pagamento desfeito: a cobrança voltou a ficar pendente.");
}

export async function excluirCobranca(id: string, _: Estado): Promise<Estado> {
  const { supabase } = await sessao();
  const { error } = await supabase.from("pagamentos").delete().eq("id", id);
  if (error) {
    console.error("pagamentos.excluir", error.code);
    return falha(ERRO_GERAL);
  }
  atualizar();
  return sucesso("Cobrança excluída.");
}

export async function cobrarSessao(sessaoId: string, _: Estado): Promise<Estado> {
  const { supabase } = await sessao();
  const eu = await perfil();
  const { data: s, error: erroSessao } = await supabase
    .from("sessoes")
    .select("paciente_id, valor, inicio")
    .eq("id", sessaoId)
    .maybeSingle();
  if (erroSessao) {
    console.error("pagamentos.sessao.ler", erroSessao.code);
    return falha(ERRO_GERAL);
  }
  if (!s) return falha("Sessão não encontrada.");
  if (!s.valor || s.valor <= 0) return falha("Defina o valor da sessão antes de gerar a cobrança.");

  const { error } = await supabase.from("pagamentos").upsert(
    { paciente_id: s.paciente_id, sessao_id: sessaoId, valor: s.valor, vencimento: noFuso(s.inicio, eu.fuso).data },
    { onConflict: "sessao_id", ignoreDuplicates: true },
  );
  if (error) {
    console.error("pagamentos.sessao", error.code);
    return falha(ERRO_GERAL);
  }
  atualizar();
  return sucesso("Cobrança gerada.");
}

export async function novaCobranca(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const eu = await perfil();
  const pacienteId = String(fd.get("paciente_id") ?? "");
  const valor = lerValor(fd.get("valor"));
  const vencimento = String(fd.get("vencimento") ?? "") || hoje(eu.fuso);
  const pago = fd.get("ja_pago") === "1";

  if (!pacienteId) return falha("Escolha o paciente.");
  if (valor == null || Number.isNaN(valor) || valor <= 0) return falha("Digite um valor maior que zero, como 150 ou 150,00.");
  if (!dataValida(vencimento)) return falha("Confira a data.");

  const { error } = await supabase.from("pagamentos").insert({
    paciente_id: pacienteId,
    valor,
    vencimento,
    descricao: texto(fd, "descricao", 200) || null,
    status: pago ? "pago" : "pendente",
    pago_em: pago ? vencimento : null,
  });
  if (error) {
    console.error("pagamentos.criar", error.code);
    return falha(ERRO_GERAL);
  }
  atualizar();
  redirect(`/app/financeiro?mes=${vencimento.slice(0, 7)}`);
}
