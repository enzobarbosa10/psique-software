"use client";

// Botão que copia um texto (o link de agendamento) e confirma na tela
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { botao } from "@/components/app/ui";

export function Copiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      className={botao.secundario}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2500);
        } catch {
          setCopiado(false);
        }
      }}
    >
      {copiado ? <Check aria-hidden className="size-[18px]" /> : <Copy aria-hidden className="size-[18px]" />}
      <span aria-live="polite">{copiado ? "Link copiado" : "Copiar link"}</span>
    </button>
  );
}
