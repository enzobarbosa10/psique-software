import type { Metadata } from "next";
import Link from "next/link";
import { botao } from "@/components/app/ui";
import { PaginaAviso, TelaAviso } from "@/components/erro";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <PaginaAviso>
      <TelaAviso
        titulo="Página não encontrada"
        acoes={
          <Link href="/" className={botao.primario}>
            Ir para a página inicial
          </Link>
        }
      >
        <p>Este endereço não existe ou mudou. Confira se o link está completo.</p>
        <p>Se ele veio do consultório, peça para enviarem de novo.</p>
      </TelaAviso>
    </PaginaAviso>
  );
}
