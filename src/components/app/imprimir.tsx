"use client";

// Abre a impressão do navegador, de onde também se salva em PDF
import { Printer } from "lucide-react";
import { botao } from "@/components/app/ui";

export function Imprimir() {
  return (
    <button type="button" className={botao.primario} onClick={() => window.print()}>
      <Printer aria-hidden className="size-5" /> Imprimir ou salvar PDF
    </button>
  );
}
