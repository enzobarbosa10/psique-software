"use client";

// Pedido de convite: campo de e-mail da lista, com erro, envio e confirmação.
import { useActionState, useEffect, useId, useRef } from "react";
import { joinWaitlist, type WaitlistState } from "@/app/actions";

const initial: WaitlistState = { status: "idle", email: "", message: "" };

export function WaitlistForm() {
  const [state, action, pending] = useActionState(joinWaitlist, initial);
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const failed = state.status === "error";

  // Leva o foco para o que mudou: o campo com erro ou a confirmação
  useEffect(() => {
    if (state.status === "error") inputRef.current?.focus();
    if (state.status === "done") doneRef.current?.focus();
  }, [state]);

  if (state.status === "done")
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className="rounded-controle bg-gratis px-5 py-4 text-ink">
        <p className="font-display text-xl font-bold">Pedido recebido.</p>
        <p className="mt-1 break-words">Vamos escrever para {state.email} quando chegar a sua vez.</p>
      </div>
    );

  return (
    <form action={action} noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor={id} className="sr-only">
          Seu e-mail
        </label>
        <input
          ref={inputRef}
          id={id}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          maxLength={254}
          placeholder="Seu e-mail"
          defaultValue={state.email}
          key={state.email}
          aria-invalid={failed || undefined}
          aria-describedby={`${id}-nota`}
          className={`min-h-14 min-w-0 flex-1 rounded-controle border-2 bg-white px-4 text-lg text-ink placeholder:text-[#4c6660] ${
            failed ? "border-[#b3261e]" : "border-ink"
          }`}
        />
        <input name="site" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <button
          type="submit"
          disabled={pending}
          className="min-h-14 shrink-0 rounded-controle bg-ink px-6 text-lg font-bold text-white transition-colors duration-150 hover:bg-tinta disabled:opacity-70"
        >
          {pending ? "Enviando seu pedido…" : "Pedir convite"}
        </button>
      </div>
      <p
        id={`${id}-nota`}
        aria-live="polite"
        className={`mt-2.5 text-[15px] ${failed ? "font-semibold text-[#9c1c15]" : "text-ink-soft"}`}
      >
        {failed ? state.message : "O acesso é por convite. Seu e-mail entra na lista e serve só para avisar da sua vez."}
      </p>
    </form>
  );
}
