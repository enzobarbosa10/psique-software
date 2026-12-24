"use client";

// Formulário que envia para uma ação do servidor sem apagar o que foi digitado quando dá erro.
// Mostra a mensagem de erro ou de sucesso e leva o foco até ela.
import { createContext, startTransition, use, useActionState, useEffect, useRef } from "react";
import type { Estado } from "@/lib/estado";
import { botao } from "@/components/app/ui";

const Pendente = createContext(false);

type Props = {
  acao: (anterior: Estado, dados: FormData) => Promise<Estado>;
  children: React.ReactNode;
  className?: string;
  // Limpa os campos depois de salvar (ex.: novo registro do prontuário)
  limparAoSalvar?: boolean;
  "aria-label"?: string;
};

export function Formulario({ acao, children, className, limparAoSalvar, ...resto }: Props) {
  const [estado, despachar, pendente] = useActionState(acao, {});
  const form = useRef<HTMLFormElement>(null);
  const aviso = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (estado.erro) aviso.current?.focus();
    if (estado.ok && limparAoSalvar) form.current?.reset();
  }, [estado, limparAoSalvar]);

  return (
    <form
      ref={form}
      noValidate
      className={className}
      aria-label={resto["aria-label"]}
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => despachar(dados));
      }}
    >
      <Pendente value={pendente}>{children}</Pendente>
      <p
        ref={aviso}
        tabIndex={-1}
        aria-live="polite"
        className={
          estado.erro
            ? "mt-3 rounded-controle bg-[#fde8e6] px-3 py-2 text-[15px] font-semibold text-[#8c1d15] outline-none"
            : estado.ok
              ? "mt-3 text-[15px] font-semibold text-tinta"
              : "sr-only"
        }
      >
        {estado.erro ?? estado.ok ?? ""}
      </p>
    </form>
  );
}

// Botão de envio que se desativa e troca o texto enquanto salva
export function Enviar({
  children,
  enviando = "Salvando…",
  variante = "primario",
  className = "",
  name,
  value,
}: {
  children: React.ReactNode;
  enviando?: string;
  variante?: keyof typeof botao;
  className?: string;
  name?: string;
  value?: string;
}) {
  const pendente = use(Pendente);
  const estilo = botao[variante];
  return (
    <button type="submit" name={name} value={value} disabled={pendente} className={`${estilo} ${className}`}>
      {pendente ? enviando : children}
    </button>
  );
}

