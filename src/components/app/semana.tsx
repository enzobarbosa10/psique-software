"use client";

// A semana na agenda. No celular: faixa de dias e a lista do dia escolhido.
// No computador: todos os dias lado a lado. Horário livre aparece tracejado e abre o agendamento.
import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

export type ItemDia =
  | { tipo: "sessao"; id: string; hora: string; fim: string; nome: string; status: string; online: boolean }
  | { tipo: "livre"; hora: string; data: string };

export type Dia = { data: string; abrev: string; numero: string; titulo: string; itens: ItemDia[] };

const STATUS: Record<string, string> = { realizada: "Realizada", faltou: "Faltou", cancelada: "Cancelada" };
const COR: Record<string, string> = {
  agendada: "bg-ink",
  realizada: "bg-tinta",
  faltou: "bg-ocupada",
  cancelada: "bg-piso-fundo",
};
const COLUNAS: Record<number, string> = {
  5: "lg:grid-cols-5",
  6: "lg:grid-cols-6",
  7: "lg:grid-cols-7",
};

export function Semana({ dias, hoje }: { dias: Dia[]; hoje: string }) {
  const indiceHoje = dias.findIndex((d) => d.data === hoje);
  const [escolhido, setEscolhido] = useState(indiceHoje >= 0 ? indiceHoje : 0);

  return (
    <div>
      <div role="group" aria-label="Dia da semana" className="mb-4 grid grid-flow-col gap-1.5 lg:hidden">
        {dias.map((d, i) => {
          const atual = i === escolhido;
          const sessoes = d.itens.filter((x) => x.tipo === "sessao" && x.status !== "cancelada").length;
          return (
            <button
              key={d.data}
              type="button"
              aria-pressed={atual}
              aria-label={`${d.titulo}${sessoes ? `, ${sessoes} ${sessoes === 1 ? "sessão" : "sessões"}` : ""}`}
              onClick={() => setEscolhido(i)}
              className={`flex min-h-16 flex-col items-center justify-center rounded-controle border-2 transition-colors duration-150 ${
                atual ? "border-ink bg-ink text-white" : "border-linha bg-white text-ink hover:border-ink-soft"
              }`}
            >
              <span className="text-[13px] font-semibold capitalize">{d.abrev}</span>
              <span className={`tabular font-display text-xl font-bold leading-tight ${d.data === hoje && !atual ? "underline decoration-2 underline-offset-4" : ""}`}>
                {d.numero}
              </span>
              <span aria-hidden className={`mt-0.5 h-1.5 w-1.5 rounded-full ${sessoes ? (atual ? "bg-white" : "bg-ink") : "bg-transparent"}`} />
            </button>
          );
        })}
      </div>

      <div className={`grid gap-3 ${COLUNAS[dias.length] ?? "lg:grid-cols-7"}`}>
        {dias.map((d, i) => (
          <section
            key={d.data}
            aria-label={d.titulo}
            className={`${i === escolhido ? "block" : "hidden"} min-w-0 lg:block`}
          >
            <h2 className="mb-2 hidden items-baseline gap-1.5 lg:flex">
              <span className="text-[15px] font-semibold capitalize text-ink-soft">{d.abrev}</span>
              <span
                className={`tabular font-display text-2xl font-bold ${d.data === hoje ? "rounded-md bg-ink px-1.5 text-white" : ""}`}
              >
                {d.numero}
              </span>
            </h2>
            <h2 className="sr-only lg:hidden">{d.titulo}</h2>
            {d.itens.length === 0 ? (
              <p className="rounded-[14px] border border-linha bg-white/60 px-4 py-6 text-center text-[15px] text-ink-soft">
                Nenhuma sessão nem horário livre neste dia.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {d.itens.map((it) => (
                  <li key={it.tipo === "sessao" ? it.id : `livre-${it.hora}`}>
                    {it.tipo === "sessao" ? (
                      <Link
                        href={`/app/sessoes/${it.id}`}
                        className={`flex min-h-14 items-stretch gap-3 rounded-controle border border-linha bg-white px-3 py-2 transition-colors hover:border-ink-soft ${
                          it.status === "cancelada" ? "opacity-70" : ""
                        }`}
                      >
                        <span aria-hidden className={`w-1 shrink-0 rounded-full ${COR[it.status]}`} />
                        <span className="min-w-0 flex-1">
                          <span className="tabular block text-[15px] font-bold">
                            {it.hora}
                            <span className="font-normal text-ink-soft lg:hidden"> às {it.fim}</span>
                          </span>
                          <span className={`block truncate ${it.status === "cancelada" ? "line-through" : ""}`}>
                            {it.nome}
                          </span>
                          {(STATUS[it.status] || it.online) && (
                            <span className="block text-sm font-semibold text-ink-soft">
                              {[STATUS[it.status], it.online && "Online"].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </span>
                      </Link>
                    ) : (
                      <Link
                        href={`/app/sessoes/nova?data=${it.data}&hora=${it.hora}`}
                        className="flex min-h-12 items-center gap-3 rounded-controle border-2 border-dashed border-livre/60 px-3 text-ink-soft transition-colors hover:border-livre hover:bg-white hover:text-ink"
                      >
                        <span className="tabular text-[15px] font-bold text-ink">{it.hora}</span>
                        <span className="flex-1 text-[15px]">Livre</span>
                        <Plus aria-hidden className="size-[18px]" />
                        <span className="sr-only">Agendar às {it.hora}</span>
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
