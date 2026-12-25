"use client";

// Faixa de dias e grade de horários livres. Serve para marcar e para remarcar.
import { useState } from "react";
import type { DiaLivre } from "@/components/agendar/dias";

export type Escolha = { iso: string; hora: string; dia: string };

export function SeletorHorario({
  dias,
  escolhido,
  aoEscolher,
}: {
  dias: DiaLivre[];
  escolhido: Escolha | null;
  aoEscolher: (e: Escolha | null) => void;
}) {
  // Guarda a data, e não a posição: a lista pode mudar quando um horário é ocupado
  const [data, setData] = useState(dias[0]?.data);
  const dia = dias.find((d) => d.data === data) ?? dias[0];
  if (!dia) return null;

  return (
    <>
      <h2 className="mb-3 font-display text-xl font-bold">Escolha o dia</h2>
      <div role="group" aria-label="Dias com horário livre" className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-2">
        {dias.map((d) => (
          <button
            key={d.data}
            type="button"
            aria-pressed={d.data === dia.data}
            aria-label={`${d.titulo}, ${d.horarios.length} ${d.horarios.length === 1 ? "horário" : "horários"}`}
            onClick={() => {
              setData(d.data);
              aoEscolher(null);
            }}
            className={`flex min-h-[76px] w-[68px] shrink-0 snap-start flex-col items-center justify-center rounded-controle border-2 transition-colors duration-150 ${
              d.data === dia.data ? "border-ink bg-ink text-white" : "border-linha bg-white hover:border-ink-soft"
            }`}
          >
            <span className="text-[13px] font-semibold capitalize">{d.abrev}</span>
            <span className="tabular font-display text-2xl font-bold leading-tight">{d.numero}</span>
            <span className="text-xs">{d.mes}</span>
          </button>
        ))}
      </div>

      <h2 className="mb-3 mt-6 font-display text-xl font-bold first-letter:uppercase">{dia.titulo}</h2>
      <div role="group" aria-label="Horários livres" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {dia.horarios.map((h) => (
          <button
            key={h.iso}
            type="button"
            aria-pressed={h.iso === escolhido?.iso}
            onClick={() => aoEscolher({ ...h, dia: dia.titulo })}
            className={`tabular min-h-12 rounded-controle border-2 text-lg font-bold transition-colors duration-150 ${
              h.iso === escolhido?.iso ? "border-ink bg-ink text-white" : "border-dashed border-livre/70 bg-white hover:border-livre"
            }`}
          >
            {h.hora}
          </button>
        ))}
      </div>
    </>
  );
}
