"use server";

// Agenda: criar, alterar, remarcar, cancelar e marcar como realizada ou falta.
// O banco faz cada operação inteira ou nada (sessão, cobrança e ficha nova) e recusa horários sobrepostos.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { perfil, sessao } from "@/lib/auth";
import { dataValida, horaValida, instante, somarDias } from "@/lib/datas";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";
import { lerValor, texto } from "@/lib/formato";

const OCUPADO = "Esse horário já está ocupado por outra sessão. Escolha outro.";
const DADOS = "Confira a data, a duração e o valor da sessão.";
const SUMIU = "Essa sessão não foi encontrada. Volte para a agenda e abra de novo.";

type Resposta = { ok?: boolean; erro?: string; primeira?: string; criadas?: number; cobranca?: string | null };

function atualizar(id: string) {
  revalidatePath(`/app/sessoes/${id}`);
  revalidatePath("/app");
  revalidatePath("/app/financeiro");
  revalidatePath("/app/pacientes", "layout");
}

function lerHorario(fd: FormData, fuso: string) {
  const data = String(fd.get("data") ?? "");
  const hora = String(fd.get("hora") ?? "");
  const duracao = Number(fd.get("duracao") ?? 0);
  const valor = lerValor(fd.get("valor"));
  const modalidade = fd.get("modalidade") === "online" ? "online" : "presencial";

  if (!dataValida(data)) return { erro: "Escolha a data da sessão." };
  if (!horaValida(hora)) return { erro: "Escolha o horário da sessão." };
  if (!Number.isInteger(duracao) || duracao < 15 || duracao > 240)
    return { erro: "A duração precisa ficar entre 15 e 240 minutos." };
  if (Number.isNaN(valor)) return { erro: "Confira o valor: use só números, como 150 ou 150,00." };

  return { data, hora, duracao, valor, modalidade, inicio: instante(data, hora, fuso) };
}

export async function criarSessao(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const eu = await perfil();
  const h = lerHorario(fd, eu.fuso);
  if (h.erro || !h.inicio) return falha(h.erro ?? ERRO_GERAL);

  // Paciente existente ou cadastro rápido só com o nome
  const escolhido = String(fd.get("paciente_id") ?? "");
  const novo = escolhido === "novo" || !escolhido;
  const nome = novo ? texto(fd, "novo_nome", 120) : "";
  if (novo && !nome) return falha(escolhido === "novo" ? "Digite o nome do paciente novo." : "Escolha o paciente.");

  // Uma data por semana. A que estiver ocupada fica de fora; se nenhuma couber, nada é gravado.
  const semanas = Math.min(Math.max(Math.trunc(Number(fd.get("repetir") ?? 1)) || 1, 1), 26);
  const inicios = Array.from({ length: semanas }, (_, i) =>
    instante(somarDias(h.data, i * 7), h.hora, eu.fuso).toISOString(),
  );
  const { data, error } = await supabase.rpc("criar_sessoes", {
    p_paciente: novo ? null : escolhido,
    p_novo_nome: novo ? nome : null,
    p_inicios: inicios,
    p_duracao: h.duracao,
    p_modalidade: h.modalidade,
    p_valor: h.valor, // vazio: o banco usa o valor do paciente ou o padrão
  });
  const r = data as Resposta | null;
  if (r?.erro === "ocupado")
    return falha(semanas === 1 ? OCUPADO : "Todos esses horários já estão ocupados. Escolha outro.");
  if (r?.erro === "paciente" || error?.code === "22P02") return falha("Esse paciente não foi encontrado.");
  if (r?.erro === "dados") return falha(DADOS);
  if (error || !r?.primeira) {
    console.error("sessoes.criar", error?.code);
    return falha(ERRO_GERAL);
  }

  const criadas = r.criadas ?? 1;
  revalidatePath("/app");
  revalidatePath("/app/pacientes", "layout");
  redirect(`/app/sessoes/${r.primeira}?criadas=${criadas}&conflitos=${semanas - criadas}`);
}

export async function alterarSessao(id: string, _: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const eu = await perfil();
  const h = lerHorario(fd, eu.fuso);
  if (h.erro || !h.inicio) return falha(h.erro ?? ERRO_GERAL);

  const fim = new Date(h.inicio.getTime() + h.duracao * 60_000);
  const { data, error } = await supabase.rpc("alterar_sessao", {
    p_id: id,
    p_inicio: h.inicio.toISOString(),
    p_fim: fim.toISOString(),
    p_modalidade: h.modalidade,
    p_valor: h.valor,
  });
  const r = data as Resposta | null;
  if (r?.erro === "ocupado") return falha(OCUPADO);
  if (r?.erro === "nao_encontrada") return falha(SUMIU);
  if (r?.erro === "dados") return falha(DADOS);
  if (error || !r?.ok) {
    console.error("sessoes.alterar", error?.code);
    return falha(ERRO_GERAL);
  }
  atualizar(id);
  return sucesso(`Sessão atualizada.${COBRANCA_AO_ALTERAR[r.cobranca ?? ""] ?? ""}`);
}

const COBRANCA_AO_ALTERAR: Record<string, string> = {
  atualizada: " A cobrança pendente foi atualizada também.",
  removida: " Como a sessão ficou sem valor, a cobrança pendente foi removida.",
  paga: " O pagamento já registrado continua com o valor antigo. Se ele mudou, desfaça o pagamento e salve o novo valor aqui de novo.",
};

const MENSAGENS: Record<string, string> = {
  agendada: "Sessão de volta à agenda.",
  realizada: "Sessão marcada como realizada.",
  faltou: "Falta registrada.",
  cancelada: "Sessão cancelada. O horário ficou livre.",
};

// A situação vem do botão tocado: um formulário só, para a mensagem continuar na tela quando os botões mudam
export async function mudarStatus(id: string, _: Estado, fd: FormData): Promise<Estado> {
  const status = String(fd.get("status") ?? "");
  if (!Object.hasOwn(MENSAGENS, status)) return falha(ERRO_GERAL);
  const { supabase } = await sessao();
  const { data, error } = await supabase.rpc("mudar_status_sessao", { p_id: id, p_status: status });
  const r = data as Resposta | null;
  if (r?.erro === "ocupado") return falha("Esse horário foi ocupado por outra sessão. Remarque para outro horário.");
  if (r?.erro === "nao_encontrada") return falha(SUMIU);
  if (error || !r?.ok) {
    console.error("sessoes.status", error?.code);
    return falha(ERRO_GERAL);
  }

  atualizar(id);
  return sucesso(MENSAGENS[status] + avisoCobranca(status, r.cobranca));
}

// Diz o que aconteceu com a cobrança quando não é o óbvio
function avisoCobranca(status: string, cobranca: string | null | undefined) {
  if (status === "agendada" && cobranca === "removida")
    return " A cobrança pendente saiu e volta quando você marcar a sessão como realizada.";
  if (status === "faltou" && cobranca === "mantida")
    return " A cobrança pendente continua. Se você não cobra faltas, exclua em Pagamento.";
  // Sem cobrança depois de "realizada" só acontece quando a sessão não tem valor
  if (status === "realizada" && !cobranca)
    return " Ela está sem valor, então nenhuma cobrança foi criada. Se for cobrar, preencha o valor da sessão e gere a cobrança em Pagamento.";
  if (status === "cancelada" && cobranca === "paga") return " O pagamento já registrado continua no financeiro.";
  return "";
}
