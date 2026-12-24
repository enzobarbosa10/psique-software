// Página pública do link de agendamento: só horários livres, sem nada sobre outros pacientes.
import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { agendar } from "@/actions/agendar";
import { Agendador, type DiaLivre } from "@/components/agendar/agendador";
import { SITE } from "@/config/site";
import { agoraMs, diaCurto, diaLongo, diaSemanaAbrev, hoje, noFuso, somarDias } from "@/lib/datas";
import { conflita, horariosDoDia, type Intervalo, type Janela } from "@/lib/horarios";
import { createPublicClient } from "@/lib/supabase/server";

type Agenda = {
  nome: string;
  crp: string | null;
  apresentacao: string | null;
  fuso: string;
  duracao_min: number;
  intervalo_min: number;
  antecedencia_horas: number;
  janela_dias: number;
  modalidades: string;
  disponibilidade: Janela[];
  ocupados: Intervalo[];
};

const carregar = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const { data, error } = await createPublicClient().rpc("agenda_publica", { p_slug: slug });
  if (error) throw new Error("Não foi possível carregar a agenda.");
  return data as Agenda | null;
});

export async function generateMetadata({ params }: PageProps<"/agendar/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const agenda = await carregar(slug);
  return {
    title: agenda ? `Agendar com ${agenda.nome || "o consultório"}` : "Agendamento",
    robots: { index: false },
  };
}

const MODALIDADES: Record<string, string> = {
  ambas: "Presencial ou online",
  presencial: "Presencial",
  online: "Online",
};

export default async function Page({ params }: PageProps<"/agendar/[slug]">) {
  const { slug } = await params;
  await connection();
  const agenda = await carregar(slug);
  if (!agenda) notFound();

  const { fuso } = agenda;
  const limite = agoraMs() + agenda.antecedencia_horas * 3_600_000;
  const primeiro = hoje(fuso);
  const dias: DiaLivre[] = [];
  for (let i = 0; i <= agenda.janela_dias; i++) {
    const data = somarDias(primeiro, i);
    const horarios = horariosDoDia(data, agenda.disponibilidade, agenda.duracao_min, agenda.intervalo_min, fuso)
      .filter((h) => h.getTime() >= limite && !conflita(h, agenda.duracao_min, agenda.ocupados))
      .map((h) => ({ iso: h.toISOString(), hora: noFuso(h, fuso).hora }));
    if (!horarios.length) continue;
    dias.push({
      data,
      abrev: diaSemanaAbrev(data),
      numero: String(Number(data.slice(8))),
      mes: diaCurto(data).split(" ").pop()?.replace(".", "") ?? "",
      titulo: diaLongo(data),
      horarios,
    });
  }

  const nome = agenda.nome || "Consultório";

  return (
    <div className="flex min-h-dvh flex-col">
      <main id="conteudo" className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16 pt-8 sm:pt-14">
        <p className="text-[15px] font-semibold text-ink-soft">Agendamento online</p>
        <h1 className="mt-1 text-balance font-display text-[40px] font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-[52px]">
          {nome}
        </h1>
        <p className="mt-2 text-ink-soft">
          {agenda.crp && <>CRP {agenda.crp} · </>}
          Sessão de {agenda.duracao_min} min · {MODALIDADES[agenda.modalidades]}
        </p>
        {agenda.apresentacao && <p className="mt-4 max-w-[60ch] whitespace-pre-line text-lg leading-relaxed">{agenda.apresentacao}</p>}

        <div className="mt-8 sm:mt-10">
          <Agendador
            dias={dias}
            modalidades={agenda.modalidades}
            profissional={nome}
            acao={agendar.bind(null, slug, fuso)}
          />
        </div>
      </main>
      <footer className="border-t border-linha px-5 py-6 text-center text-sm text-ink-soft">
        Agenda organizada com o{" "}
        <Link href="/" className="font-semibold underline" translate="no">
          {SITE.name}
        </Link>
        . Horários mostrados no fuso de {fuso === "America/Sao_Paulo" ? "Brasília" : fuso.split("/")[1]?.replace("_", " ")}.
      </footer>
    </div>
  );
}
