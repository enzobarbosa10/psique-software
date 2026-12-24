"use client";

// O paciente escolhe o dia, o horário, deixa nome e telefone, e a sessão cai na agenda.
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { CalendarCheck } from "lucide-react";
import type { Estado } from "@/lib/estado";
import { botao, Campo } from "@/components/app/ui";

export type DiaLivre = { data: string; abrev: string; numero: string; mes: string; titulo: string; horarios: { iso: string; hora: string }[] };

export function Agendador({
  dias,
  modalidades,
  profissional,
  acao,
}: {
  dias: DiaLivre[];
  modalidades: string;
  profissional: string;
  acao: (e: Estado, fd: FormData) => Promise<Estado>;
}) {
  const [diaIdx, setDiaIdx] = useState(0);
  const [horario, setHorario] = useState<string | null>(null);
  const [estado, despachar, pendente] = useActionState(acao, {});
  const formRef = useRef<HTMLDivElement>(null);
  const avisoRef = useRef<HTMLParagraphElement>(null);
  const prontoRef = useRef<HTMLDivElement>(null);

  const dia = dias[diaIdx];
  const escolhido = dia?.horarios.find((h) => h.iso === horario);

  useEffect(() => {
    if (estado.erro) avisoRef.current?.focus();
    if (estado.ok) prontoRef.current?.focus();
  }, [estado]);

  if (estado.ok)
    return (
      <div ref={prontoRef} tabIndex={-1} role="status" className="rounded-[14px] bg-tinta-clara p-5 outline-none sm:p-6">
        <CalendarCheck aria-hidden className="size-8 text-tinta" />
        <p className="mt-3 font-display text-[28px] font-extrabold leading-tight tracking-[-0.02em]">Sessão marcada</p>
        <p className="mt-1 text-lg first-letter:uppercase">{estado.ok}.</p>
        <p className="mt-3 text-ink-soft">
          {profissional} já vê a sessão na agenda. Se precisar remarcar ou cancelar, fale direto com o consultório.
        </p>
      </div>
    );

  if (!dias.length)
    return (
      <p className="rounded-[14px] border-2 border-dashed border-ink/20 px-5 py-8 text-center text-ink-soft">
        Não há horários livres nos próximos dias. Tente de novo mais tarde ou fale direto com o consultório.
      </p>
    );

  return (
    <div>
      <h2 className="mb-3 font-display text-xl font-bold">Escolha o dia</h2>
      <div role="group" aria-label="Dias com horário livre" className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-2">
        {dias.map((d, i) => (
          <button
            key={d.data}
            type="button"
            aria-pressed={i === diaIdx}
            aria-label={`${d.titulo}, ${d.horarios.length} ${d.horarios.length === 1 ? "horário" : "horários"}`}
            onClick={() => {
              setDiaIdx(i);
              setHorario(null);
            }}
            className={`flex min-h-[76px] w-[68px] shrink-0 snap-start flex-col items-center justify-center rounded-controle border-2 transition-colors duration-150 ${
              i === diaIdx ? "border-ink bg-ink text-white" : "border-linha bg-white hover:border-ink-soft"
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
            aria-pressed={h.iso === horario}
            onClick={() => {
              setHorario(h.iso);
              requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
            }}
            className={`tabular min-h-12 rounded-controle border-2 text-lg font-bold transition-colors duration-150 ${
              h.iso === horario ? "border-ink bg-ink text-white" : "border-dashed border-livre/70 bg-white hover:border-livre"
            }`}
          >
            {h.hora}
          </button>
        ))}
      </div>

      {escolhido && (
        <div ref={formRef} className="mt-8 scroll-mt-4 rounded-[14px] border border-linha bg-white p-4 sm:p-5">
          <p className="font-display text-xl font-bold">
            <span className="first-letter:uppercase">{dia.titulo}</span>, às <span className="tabular">{escolhido.hora}</span>
          </p>
          <form
            noValidate
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              startTransition(() => despachar(fd));
            }}
          >
            <input type="hidden" name="inicio" value={escolhido.iso} />
            <input name="site" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            <Campo rotulo="Seu nome" name="nome" required maxLength={120} autoComplete="name" />
            <Campo
              rotulo="Telefone (WhatsApp)"
              name="telefone"
              type="tel"
              inputMode="tel"
              required
              autoComplete="tel"
              placeholder="(11) 98888-7777"
            />
            <Campo rotulo="E-mail (opcional)" name="email" type="email" inputMode="email" autoComplete="email" />
            {modalidades === "ambas" ? (
              <fieldset>
                <legend className="mb-1.5 text-[15px] font-semibold">Como prefere</legend>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ["presencial", "Presencial"],
                    ["online", "Online"],
                  ].map(([v, r], i) => (
                    <label
                      key={v}
                      className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-controle border-2 border-linha font-semibold has-checked:border-ink has-checked:bg-ink has-checked:text-white"
                    >
                      <input type="radio" name="modalidade" value={v} defaultChecked={i === 0} className="sr-only" />
                      {r}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : (
              <input type="hidden" name="modalidade" value={modalidades} />
            )}
            <label className="flex gap-3 text-[15px] leading-snug">
              <input type="checkbox" name="aceite" required className="mt-0.5 size-5 shrink-0 accent-ink" />
              <span>
                Meu nome e telefone vão só para {profissional}, para marcar e confirmar a sessão. Outros pacientes não veem
                nada.
              </span>
            </label>
            <p
              ref={avisoRef}
              tabIndex={-1}
              aria-live="polite"
              className={estado.erro ? "rounded-controle bg-[#fde8e6] px-3 py-2 text-[15px] font-semibold text-[#8c1d15] outline-none" : "sr-only"}
            >
              {estado.erro ?? ""}
            </p>
            <button type="submit" disabled={pendente} className={`${botao.primario} w-full`}>
              {pendente ? "Marcando…" : "Marcar sessão"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
