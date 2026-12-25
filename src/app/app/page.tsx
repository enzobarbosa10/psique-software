// Agenda da semana: sessões marcadas, folgas e horários livres dos horários de atendimento.
import { cookies } from "next/headers";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { AtualizarSozinha } from "@/components/app/atualizar-sozinha";
import { Novidades, buscarNovidades } from "@/components/app/novidades";
import { PrimeirosPassos } from "@/components/app/primeiros-passos";
import { Semana, type Dia, type ItemDia } from "@/components/app/semana";
import { Cabecalho, botao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import {
  agoraMs,
  dataValida,
  diaDaSemana,
  diaLongo,
  diaSemanaAbrev,
  hoje,
  inicioDaSemana,
  instante,
  intervaloSemana,
  noFuso,
  somarDias,
} from "@/lib/datas";
import { conflita, horariosDoDia } from "@/lib/horarios";

export const metadata = { title: "Agenda" };

export default async function Page({ searchParams }: PageProps<"/app">) {
  const { supabase } = await sessao();
  const eu = await perfil();
  const sp = await searchParams;
  const diaHoje = hoje(eu.fuso);
  const semana = inicioDaSemana(dataValida(sp.semana) ? sp.semana : diaHoje);
  const de = instante(semana, "00:00", eu.fuso).toISOString();
  const ate = instante(somarDias(semana, 7), "00:00", eu.fuso).toISOString();

  const [rSessoes, rDisponibilidade, rPacientes, rBloqueios, novidades, biscoitos] = await Promise.all([
    supabase
      .from("sessoes")
      .select("id, inicio, fim, status, modalidade, pacientes(nome)")
      .gte("inicio", de)
      .lt("inicio", ate)
      .order("inicio"),
    supabase.from("disponibilidade").select("dia_semana, inicio, fim").order("inicio"),
    supabase.from("pacientes").select("id", { count: "exact", head: true }),
    supabase.from("bloqueios").select("id, inicio, fim, motivo").gt("fim", de).lt("inicio", ate).order("inicio"),
    buscarNovidades(supabase, eu.novidades_vistas_em),
    cookies(),
  ]);
  // Uma falha não pode parecer agenda vazia nem horário livre
  const erro = rSessoes.error ?? rDisponibilidade.error ?? rPacientes.error ?? rBloqueios.error;
  if (erro) {
    console.error("agenda.carregar", erro.code);
    throw new Error("Não foi possível carregar a agenda.");
  }
  const sessoes = rSessoes.data ?? [];
  const bloqueios = rBloqueios.data ?? [];

  const janelas = (rDisponibilidade.data ?? []).map((d) => ({ dia: d.dia_semana, inicio: d.inicio, fim: d.fim }));
  const ocupados = [...sessoes.filter((s) => s.status !== "cancelada"), ...bloqueios];
  const agora = agoraMs();

  let livresSemana = 0;
  let sessoesSemana = 0;
  const dias: Dia[] = [];
  for (let i = 0; i < 7; i++) {
    const data = somarDias(semana, i);
    const itens: (ItemDia & { ordem: number })[] = [];

    for (const s of sessoes) {
      if (noFuso(s.inicio, eu.fuso).data !== data) continue;
      if (s.status !== "cancelada") sessoesSemana++;
      itens.push({
        tipo: "sessao",
        id: s.id,
        hora: noFuso(s.inicio, eu.fuso).hora,
        fim: noFuso(s.fim, eu.fuso).hora,
        nome: s.pacientes?.nome ?? "Paciente",
        status: s.status,
        online: s.modalidade === "online",
        ordem: new Date(s.inicio).getTime(),
      });
    }
    for (const h of horariosDoDia(data, janelas, eu.duracao_min, eu.intervalo_min, eu.fuso)) {
      if (h.getTime() < agora || conflita(h, eu.duracao_min, ocupados)) continue;
      livresSemana++;
      itens.push({ tipo: "livre", hora: noFuso(h, eu.fuso).hora, data, ordem: h.getTime() - 1 });
    }

    // Sábado e domingo só aparecem se houver atendimento ou sessão; folga sozinha não abre a coluna
    const fimDeSemana = [0, 6].includes(diaDaSemana(data));
    const atende = janelas.some((j) => j.dia === diaDaSemana(data));
    if (fimDeSemana && !atende && itens.length === 0) continue;

    const comeco = instante(data, "00:00", eu.fuso).getTime();
    const final = instante(somarDias(data, 1), "00:00", eu.fuso).getTime();
    for (const b of bloqueios) {
      const inicio = Math.max(new Date(b.inicio).getTime(), comeco);
      const fim = Math.min(new Date(b.fim).getTime(), final);
      if (inicio >= fim) continue;
      itens.push({
        tipo: "bloqueio",
        id: b.id,
        hora: noFuso(new Date(inicio), eu.fuso).hora,
        fim: fim === final ? "24:00" : noFuso(new Date(fim), eu.fuso).hora,
        diaInteiro: inicio === comeco && fim === final,
        motivo: b.motivo,
        ordem: inicio - 2,
      });
    }

    dias.push({
      data,
      abrev: diaSemanaAbrev(data),
      numero: String(Number(data.slice(8))),
      titulo: diaLongo(data),
      itens: itens.sort((a, b) => a.ordem - b.ordem).map(({ ordem, ...it }) => (void ordem, it as ItemDia)),
    });
  }

  const passos = [
    { feito: Boolean(eu.nome && eu.crp), href: "/app/ajustes#perfil", texto: "Complete seu perfil com nome e CRP." },
    {
      feito: (eu.valor_padrao ?? 0) > 0,
      href: "/app/ajustes#sessao",
      texto: "Defina o valor da sessão. Sem valor, a sessão realizada não gera cobrança.",
    },
    {
      feito: janelas.length > 0,
      href: "/app/ajustes#horarios",
      texto: "Cadastre seus horários de atendimento. Eles viram os horários livres da agenda.",
    },
    { feito: eu.link_ativo, href: "/app/ajustes#link", texto: "Ative seu link de agendamento e mande para os pacientes." },
    { feito: (rPacientes.count ?? 0) > 0, href: "/app/pacientes/novo", texto: "Cadastre os pacientes que você já atende." },
  ];
  const mostrarPassos = passos.some((p) => !p.feito) && !biscoitos.has("passos_dispensados");
  const nav = "inline-flex size-12 items-center justify-center rounded-controle border-2 border-linha bg-white hover:border-ink";

  return (
    <>
      <Cabecalho
        titulo="Agenda"
        subtitulo={
          <span className="tabular">
            {intervaloSemana(semana)} · {sessoesSemana} {sessoesSemana === 1 ? "sessão" : "sessões"}
            {janelas.length > 0 && ` · ${livresSemana} ${livresSemana === 1 ? "horário livre" : "horários livres"}`}
          </span>
        }
        acoes={
          <>
            <div className="flex gap-1.5">
              <Link href={`/app?semana=${somarDias(semana, -7)}`} className={nav} aria-label="Semana anterior">
                <ChevronLeft aria-hidden className="size-5" />
              </Link>
              {semana !== inicioDaSemana(diaHoje) && (
                <Link href="/app" className={`${botao.secundario} border-linha px-4`}>
                  Hoje
                </Link>
              )}
              <Link href={`/app?semana=${somarDias(semana, 7)}`} className={nav} aria-label="Próxima semana">
                <ChevronRight aria-hidden className="size-5" />
              </Link>
            </div>
            <Link href="/app/sessoes/nova" className={botao.primario}>
              <Plus aria-hidden className="size-5" /> Nova sessão
            </Link>
          </>
        }
      />

      <Novidades dados={novidades} fuso={eu.fuso} />
      {mostrarPassos && <PrimeirosPassos passos={passos} />}

      <AtualizarSozinha />
      <Semana key={semana} dias={dias} hoje={diaHoje} />

      <p className="mt-6 text-center">
        <Link
          href="/app/folgas"
          className="inline-flex min-h-11 items-center text-[15px] font-semibold text-ink-soft underline decoration-2 hover:text-ink"
        >
          Bloquear dias ou horários
        </Link>
      </p>
    </>
  );
}
