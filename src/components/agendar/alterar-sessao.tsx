"use client";

// Cancelar e remarcar pelo link da sessão, com confirmação antes de cada um. Continua na tela
// depois da mudança, para o aviso do que aconteceu não sumir quando a página se atualiza.
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { Estado } from "@/lib/estado";
import { botao } from "@/components/app/ui";
import type { DiaLivre } from "@/components/agendar/dias";
import { SeletorHorario, type Escolha } from "@/components/agendar/seletor-horario";

type Acao = "cancelar" | "remarcar";

export function AlterarSessao({
  cancelada,
  podeAlterar,
  prazo,
  dias,
  cancelar,
  remarcar,
}: {
  cancelada: boolean;
  podeAlterar: boolean;
  prazo: string;
  dias: DiaLivre[] | null; // null = o link de agendamento está desligado, então só cancela
  cancelar: (e: Estado) => Promise<Estado>;
  remarcar: (e: Estado, fd: FormData) => Promise<Estado>;
}) {
  const [aberto, setAberto] = useState<Acao | null>(null);
  const [escolhido, setEscolhido] = useState<Escolha | null>(null);
  const [estado, despachar, pendente] = useActionState(async (anterior: Estado, fd: FormData | null) => {
    const r = fd ? await remarcar(anterior, fd) : await cancelar(anterior);
    // O horário recusado sai da lista; depois de dar certo, o painel fecha
    startTransition(() => {
      setEscolhido(null);
      if (r.ok) setAberto(null);
    });
    return r;
  }, {});
  const avisoRef = useRef<HTMLParagraphElement>(null);
  const painelRef = useRef<HTMLElement>(null);
  const confirmarRef = useRef<HTMLDivElement>(null);
  const botoesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (estado.erro || estado.ok) avisoRef.current?.focus();
  }, [estado]);
  useEffect(() => {
    if (aberto) painelRef.current?.focus();
  }, [aberto]);

  function voltar() {
    setAberto(null);
    setEscolhido(null);
    requestAnimationFrame(() => botoesRef.current?.querySelector("button")?.focus());
  }

  const aviso = estado.erro ?? estado.ok;

  return (
    <div className="mt-6">
      <p
        ref={avisoRef}
        tabIndex={-1}
        aria-live="polite"
        className={
          !aviso
            ? "sr-only"
            : estado.erro
              ? "mb-5 rounded-controle bg-[#fde8e6] px-4 py-3 font-semibold text-[#8c1d15] outline-none"
              : "mb-5 rounded-controle bg-tinta-clara px-4 py-3 font-semibold text-ink outline-none"
        }
      >
        {aviso ?? ""}
      </p>

      {cancelada ? (
        <p className="text-lg text-ink-soft">Para marcar outra sessão, fale direto com o consultório.</p>
      ) : !podeAlterar ? (
        <p className="text-lg text-ink-soft">
          O prazo para remarcar ou cancelar pelo link já passou. Se precisar mudar, fale direto com o consultório.
        </p>
      ) : aberto === "cancelar" ? (
        <section
          ref={painelRef}
          tabIndex={-1}
          aria-labelledby="titulo-cancelar"
          className="rounded-[14px] border border-linha bg-white p-4 outline-none sm:p-5"
        >
          <h2 id="titulo-cancelar" className="font-display text-xl font-bold">
            Cancelar esta sessão?
          </h2>
          <p className="mt-1 text-ink-soft">O horário fica livre para outra pessoa e não dá para desfazer por aqui.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pendente}
              onClick={() => startTransition(() => despachar(null))}
              className={botao.perigo}
            >
              {pendente ? "Cancelando…" : "Sim, cancelar sessão"}
            </button>
            <button type="button" disabled={pendente} onClick={voltar} className={botao.discreto}>
              Voltar
            </button>
          </div>
        </section>
      ) : aberto === "remarcar" && dias ? (
        <section ref={painelRef} tabIndex={-1} aria-label="Remarcar sessão" className="outline-none">
          {dias.length ? (
            <SeletorHorario
              dias={dias}
              escolhido={escolhido}
              aoEscolher={(e) => {
                setEscolhido(e);
                if (e)
                  requestAnimationFrame(() => confirmarRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
              }}
            />
          ) : (
            <p className="rounded-[14px] border-2 border-dashed border-ink/20 px-5 py-8 text-center text-ink-soft">
              Não há outros horários livres nos próximos dias. Sua sessão continua marcada.
            </p>
          )}
          {escolhido && (
            <div ref={confirmarRef} className="mt-8 scroll-mb-4 rounded-[14px] border border-linha bg-white p-4 sm:p-5">
              <p className="font-display text-xl font-bold">
                Mudar para {escolhido.dia}, às <span className="tabular">{escolhido.hora}</span>?
              </p>
              <button
                type="button"
                disabled={pendente}
                onClick={() => {
                  const fd = new FormData();
                  fd.set("inicio", escolhido.iso);
                  startTransition(() => despachar(fd));
                }}
                className={`${botao.primario} mt-4 w-full`}
              >
                {pendente ? "Remarcando…" : "Remarcar sessão"}
              </button>
            </div>
          )}
          <button type="button" disabled={pendente} onClick={voltar} className={`${botao.discreto} mt-4`}>
            Voltar sem mudar
          </button>
        </section>
      ) : (
        <>
          <div ref={botoesRef} className="flex flex-wrap gap-2">
            {dias && (
              <button type="button" onClick={() => setAberto("remarcar")} className={botao.primario}>
                Remarcar
              </button>
            )}
            <button type="button" onClick={() => setAberto("cancelar")} className={botao.perigo}>
              Cancelar sessão
            </button>
          </div>
          <p className="mt-3 text-[15px] text-ink-soft">
            {dias ? prazo : "Para remarcar, fale direto com o consultório."}
          </p>
        </>
      )}
    </div>
  );
}
