"use server";

// Agenda: criar, alterar, remarcar, cancelar e marcar como realizada ou falta.
// O banco recusa dois horários sobrepostos (erro 23P01), então conflito é sempre conferido lá.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { perfil, sessao } from "@/lib/auth";
import { dataValida, horaValida, instante, noFuso, somarDias } from "@/lib/datas";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";
import { lerValor, texto } from "@/lib/formato";

const OCUPADO = "23P01";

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

  // Todas as datas pedidas (uma por semana) e quais já estão ocupadas, antes de gravar qualquer coisa
  const semanas = Math.min(Math.max(Number(fd.get("repetir") ?? 1) || 1, 1), 26);
  const datas = Array.from({ length: semanas }, (_, i) => {
    const inicio = i === 0 ? h.inicio : instante(somarDias(h.data, i * 7), h.hora, eu.fuso);
    return { inicio, fim: new Date(inicio.getTime() + h.duracao * 60_000) };
  });
  const { data: ocupadas } = await supabase
    .from("sessoes")
    .select("inicio, fim")
    .neq("status", "cancelada")
    .lt("inicio", datas[datas.length - 1].fim.toISOString())
    .gt("fim", datas[0].inicio.toISOString());
  const livres = datas.filter(
    (d) => !(ocupadas ?? []).some((o) => new Date(o.inicio) < d.fim && new Date(o.fim) > d.inicio),
  );
  if (!livres.length)
    return falha(
      semanas === 1
        ? "Esse horário já está ocupado por outra sessão. Escolha outro."
        : "Todos esses horários já estão ocupados. Escolha outro.",
    );

  // Paciente existente ou cadastro rápido só com o nome
  let pacienteId = String(fd.get("paciente_id") ?? "");
  let valorPaciente: number | null = null;
  if (pacienteId === "novo" || !pacienteId) {
    const nome = texto(fd, "novo_nome", 120);
    if (!nome) return falha(pacienteId === "novo" ? "Digite o nome do paciente novo." : "Escolha o paciente.");
    const { data, error } = await supabase.from("pacientes").insert({ nome }).select("id").single();
    if (error || !data) {
      console.error("sessoes.criar.paciente", error?.code);
      return falha(ERRO_GERAL);
    }
    pacienteId = data.id;
  } else {
    const { data } = await supabase.from("pacientes").select("valor_sessao").eq("id", pacienteId).maybeSingle();
    if (!data) return falha("Esse paciente não foi encontrado.");
    valorPaciente = data.valor_sessao;
  }

  const valor = h.valor ?? valorPaciente ?? eu.valor_padrao;
  let primeira: string | null = null;
  let criadas = 0;

  // O banco ainda confere cada uma: se alguém ocupou o horário nesse meio-tempo, ela fica de fora
  for (const d of livres) {
    const { data, error } = await supabase
      .from("sessoes")
      .insert({
        paciente_id: pacienteId,
        inicio: d.inicio.toISOString(),
        fim: d.fim.toISOString(),
        modalidade: h.modalidade,
        valor,
      })
      .select("id")
      .single();
    if (error?.code === OCUPADO) continue;
    if (error || !data) {
      console.error("sessoes.criar", error?.code);
      return falha(ERRO_GERAL);
    }
    primeira ??= data.id;
    criadas++;
  }

  if (!primeira) return falha("Esse horário acabou de ser ocupado. Escolha outro.");
  revalidatePath("/app");
  redirect(`/app/sessoes/${primeira}?criadas=${criadas}&conflitos=${semanas - criadas}`);
}

export async function alterarSessao(id: string, _: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const eu = await perfil();
  const h = lerHorario(fd, eu.fuso);
  if (h.erro || !h.inicio) return falha(h.erro ?? ERRO_GERAL);

  const fim = new Date(h.inicio.getTime() + h.duracao * 60_000);
  const { error } = await supabase
    .from("sessoes")
    .update({ inicio: h.inicio.toISOString(), fim: fim.toISOString(), modalidade: h.modalidade, valor: h.valor })
    .eq("id", id);
  if (error?.code === OCUPADO) return falha("Esse horário já está ocupado por outra sessão. Escolha outro.");
  if (error) {
    console.error("sessoes.alterar", error.code);
    return falha(ERRO_GERAL);
  }
  revalidatePath(`/app/sessoes/${id}`);
  revalidatePath("/app");
  return sucesso("Sessão atualizada.");
}

const MENSAGENS: Record<string, string> = {
  agendada: "Sessão de volta à agenda.",
  realizada: "Sessão marcada como realizada.",
  faltou: "Falta registrada.",
  cancelada: "Sessão cancelada. O horário ficou livre.",
};

export async function mudarStatus(id: string, status: string, _: Estado): Promise<Estado> {
  if (!(status in MENSAGENS)) return falha(ERRO_GERAL);
  const { supabase } = await sessao();
  const eu = await perfil();

  const { data: s, error } = await supabase
    .from("sessoes")
    .update({ status })
    .eq("id", id)
    .select("paciente_id, valor, inicio")
    .single();
  if (error?.code === OCUPADO) return falha("Esse horário foi ocupado por outra sessão. Remarque para outro horário.");
  if (error || !s) {
    console.error("sessoes.status", error?.code);
    return falha(ERRO_GERAL);
  }

  // Sessão realizada com valor gera a cobrança pendente; cancelada remove a cobrança que não foi paga
  if (status === "realizada" && s.valor && s.valor > 0) {
    await supabase.from("pagamentos").upsert(
      { paciente_id: s.paciente_id, sessao_id: id, valor: s.valor, vencimento: noFuso(s.inicio, eu.fuso).data },
      { onConflict: "sessao_id", ignoreDuplicates: true },
    );
  }
  if (status === "cancelada") {
    await supabase.from("pagamentos").delete().eq("sessao_id", id).eq("status", "pendente");
  }

  revalidatePath(`/app/sessoes/${id}`);
  revalidatePath("/app");
  revalidatePath("/app/financeiro");
  return sucesso(MENSAGENS[status]);
}
