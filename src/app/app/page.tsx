// Agenda da semana: sessões marcadas e horários livres dos horários de atendimento.
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { AtualizarSozinha } from "@/components/app/atualizar-sozinha";
import { Semana, type Dia, type ItemDia } from "@/components/app/semana";
import { Cabecalho, Cartao, botao } from "@/components/app/ui";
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

  const [{ data: sessoes, error }, { data: disponibilidade }, { count: totalPacientes }] = await Promise.all([
    supabase
      .from("sessoes")
      .select("id, inicio, fim, status, modalidade, pacientes(nome)")
      .gte("inicio", de)
      .lt("inicio", ate)
      .order("inicio"),
    supabase.from("disponibilidade").select("dia_semana, inicio, fim").order("inicio"),
    supabase.from("pacientes").select("id", { count: "exact", head: true }).eq("ativo", true),
  ]);
  if (error) throw new Error("Não foi possível carregar a agenda.");

  const janelas = (disponibilidade ?? []).map((d) => ({ dia: d.dia_semana, inicio: d.inicio, fim: d.fim }));
  const ocupados = (sessoes ?? []).filter((s) => s.status !== "cancelada");
  const agora = agoraMs();

  let livresSemana = 0;
  let sessoesSemana = 0;
  const dias: Dia[] = [];
  for (let i = 0; i < 7; i++) {
    const data = somarDias(semana, i);
    const itens: (ItemDia & { ordem: number })[] = [];

    for (const s of sessoes ?? []) {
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

    // Sábado e domingo só aparecem se houver atendimento ou sessão
    const fimDeSemana = [0, 6].includes(diaDaSemana(data));
    const atende = janelas.some((j) => j.dia === diaDaSemana(data));
    if (fimDeSemana && !atende && itens.length === 0) continue;

    dias.push({
      data,
      abrev: diaSemanaAbrev(data),
      numero: String(Number(data.slice(8))),
      titulo: diaLongo(data),
      itens: itens.sort((a, b) => a.ordem - b.ordem).map(({ ordem, ...it }) => (void ordem, it as ItemDia)),
    });
  }

  const configurado = janelas.length > 0 && eu.link_ativo;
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

      {!configurado && (
        <Cartao titulo="Primeiros passos" className="mb-5">
          <ol className="space-y-2">
            <Passo feito={janelas.length > 0} href="/app/ajustes#horarios">
              Cadastre seus horários de atendimento. Eles viram os horários livres da agenda.
            </Passo>
            <Passo feito={eu.link_ativo} href="/app/ajustes#link">
              Ative seu link de agendamento e mande para os pacientes.
            </Passo>
            <Passo feito={(totalPacientes ?? 0) > 0} href="/app/pacientes/novo">
              Cadastre os pacientes que você já atende.
            </Passo>
          </ol>
        </Cartao>
      )}

      <AtualizarSozinha />
      <Semana key={semana} dias={dias} hoje={diaHoje} />
    </>
  );
}

function Passo({ feito, href, children }: { feito: boolean; href: string; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span
        aria-hidden
        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
          feito ? "border-tinta bg-tinta text-white" : "border-ink/30"
        }`}
      >
        {feito ? "✓" : ""}
      </span>
      {feito ? (
        <span className="text-ink-soft line-through decoration-1">
          <span className="sr-only">Feito: </span>
          {children}
        </span>
      ) : (
        <Link href={href} className="font-semibold underline decoration-2 underline-offset-4">
          {children}
        </Link>
      )}
    </li>
  );
}
