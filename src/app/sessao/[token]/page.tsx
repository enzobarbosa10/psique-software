// Página pública da sessão: o paciente vê data e hora, cancela, remarca e salva no calendário.
// Só abre com o link e não mostra o nome do paciente.
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CalendarPlus } from "lucide-react";
import { cancelarPeloLink, remarcarPeloLink } from "@/actions/sessao-paciente";
import { AlterarSessao } from "@/components/agendar/alterar-sessao";
import { diasLivres, nomeFuso } from "@/components/agendar/dias";
import { botao } from "@/components/app/ui";
import { SITE } from "@/config/site";
import { diaLongo, noFuso } from "@/lib/datas";
import { MODALIDADE, maiuscula } from "@/lib/formato";
import { carregarSessao, type SessaoPublica } from "./carregar";

// O endereço é a chave da sessão: não vai para buscadores nem para outros sites
export const metadata: Metadata = { title: "Seu horário", robots: { index: false }, referrer: "no-referrer" };

const TITULOS = { marcada: "Seu horário", cancelada: "Horário cancelado", encerrada: "Este horário já foi encerrado" };

function prazo(s: SessaoPublica) {
  const horas = s.agenda?.antecedencia_horas;
  if (horas === undefined) return "";
  if (horas === 0) return "Dá para mudar pelo link até a hora da sessão.";
  return `Dá para mudar pelo link até ${horas} ${horas === 1 ? "hora" : "horas"} antes.`;
}

export default async function Page({ params }: PageProps<"/sessao/[token]">) {
  const { token } = await params;
  await connection();
  const s = await carregarSessao(token);
  const ini = s && noFuso(s.inicio, s.fuso);

  return (
    <div className="flex min-h-dvh flex-col">
      <main id="conteudo" className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16 pt-8 sm:pt-14">
        <h1 className="text-balance font-display text-[36px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-[48px]">
          {s ? TITULOS[s.estado] : "Este link não existe"}
        </h1>

        {s && ini ? (
          <>
            <section aria-label="Dados da sessão" className="mt-6 rounded-[14px] border border-linha bg-white p-4 sm:p-5">
              <p className="font-display text-2xl font-bold leading-tight tracking-[-0.02em]">
                <span className={s.estado === "cancelada" ? "line-through decoration-2" : ""}>
                  {maiuscula(diaLongo(ini.data))}, <span className="tabular">{ini.hora}</span> às{" "}
                  <span className="tabular">{noFuso(s.fim, s.fuso).hora}</span>
                </span>
              </p>
              <p className="mt-1 text-[15px] text-ink-soft">Horário de {nomeFuso(s.fuso)}</p>
              <p className="mt-3 break-words text-lg">
                {MODALIDADE[s.modalidade]} com {s.profissional || "o consultório"}
              </p>
              {s.crp && <p className="text-[15px] text-ink-soft">CRP {s.crp}</p>}
              {s.estado === "marcada" && (
                <a href={`/sessao/${token}/calendario`} className={`${botao.secundario} mt-4 w-full sm:w-auto`}>
                  <CalendarPlus aria-hidden className="size-[18px]" /> Salvar no calendário
                </a>
              )}
            </section>

            {s.estado === "encerrada" ? (
              <p className="mt-6 text-lg text-ink-soft">Para marcar outra sessão, fale direto com o consultório.</p>
            ) : (
              <AlterarSessao
                cancelada={s.estado === "cancelada"}
                podeAlterar={s.pode_alterar}
                prazo={prazo(s)}
                dias={
                  s.pode_alterar && s.agenda
                    ? diasLivres(s.agenda, {
                        inicio: s.inicio,
                        duracao: (new Date(s.fim).getTime() - new Date(s.inicio).getTime()) / 60_000,
                      })
                    : null
                }
                cancelar={cancelarPeloLink.bind(null, token)}
                remarcar={remarcarPeloLink.bind(null, token)}
              />
            )}
          </>
        ) : (
          <p className="mt-4 text-lg text-ink-soft">
            Confira se o endereço foi copiado por inteiro. Se não funcionar, fale direto com o consultório.
          </p>
        )}
      </main>
      <footer className="border-t border-linha px-5 py-4 text-center text-sm text-ink-soft">
        Agenda organizada com o{" "}
        <span className="font-semibold" translate="no">
          {SITE.name}
        </span>
        .{" "}
        <Link href="/privacidade" className="inline-flex min-h-11 items-center font-semibold underline">
          Política de privacidade
        </Link>
      </footer>
    </div>
  );
}
