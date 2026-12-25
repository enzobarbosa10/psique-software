"use client";

// O paciente escolhe o dia, o horário, deixa nome e telefone, e a sessão cai na agenda.
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import type { Estado } from "@/lib/estado";
import { Copiar } from "@/components/app/copiar";
import { botao, Campo } from "@/components/app/ui";
import type { DiaLivre } from "@/components/agendar/dias";
import { SeletorHorario, type Escolha } from "@/components/agendar/seletor-horario";

// link: endereço da sessão marcada, para o paciente remarcar ou cancelar
export type EstadoAgendar = Estado & { link?: string };

export function Agendador({
  dias,
  modalidades,
  profissional,
  acao,
}: {
  dias: DiaLivre[];
  modalidades: string;
  profissional: string;
  acao: (e: EstadoAgendar, fd: FormData) => Promise<EstadoAgendar>;
}) {
  const [escolhido, setEscolhido] = useState<Escolha | null>(null);
  const [estado, despachar, pendente] = useActionState(acao, {});
  const formRef = useRef<HTMLDivElement>(null);
  const avisoRef = useRef<HTMLParagraphElement>(null);
  const prontoRef = useRef<HTMLDivElement>(null);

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
          {profissional} já vê a sessão na agenda.{" "}
          {estado.link
            ? "Guarde o link abaixo: por ele você remarca, cancela ou salva no calendário. Quem tiver o link também consegue, então não o compartilhe."
            : "Se precisar remarcar ou cancelar, fale direto com o consultório."}
        </p>
        {estado.link && (
          <>
            <p className="mt-4 select-all break-all rounded-controle bg-white px-3 py-2 text-[15px]">{estado.link}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Copiar texto={estado.link} />
              <Link href={new URL(estado.link).pathname} prefetch={false} className={botao.discreto}>
                Abrir minha sessão
              </Link>
            </div>
          </>
        )}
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
      <SeletorHorario
        dias={dias}
        escolhido={escolhido}
        aoEscolher={(e) => {
          setEscolhido(e);
          if (e) requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        }}
      />

      {escolhido && (
        <div ref={formRef} className="mt-8 scroll-mt-4 rounded-[14px] border border-linha bg-white p-4 sm:p-5">
          <p className="font-display text-xl font-bold">
            <span className="first-letter:uppercase">{escolhido.dia}</span>, às <span className="tabular">{escolhido.hora}</span>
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
            <a
              href="/privacidade"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center text-[15px] font-semibold underline"
            >
              Política de privacidade (abre em outra aba)
            </a>
            <button type="submit" disabled={pendente} className={`${botao.primario} w-full`}>
              {pendente ? "Marcando…" : "Marcar sessão"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
