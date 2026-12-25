"use client";

// Falha em qualquer página fora do sistema, inclusive nos links que o paciente abre.
// O erro não é mostrado nem registrado aqui: a mensagem pode conter dado de alguém.
import Link from "next/link";
import { botao } from "@/components/app/ui";
import { PaginaAviso, TelaAviso } from "@/components/erro";

export default function Erro({ retry }: { error: unknown; retry: () => void }) {
  return (
    <PaginaAviso>
      <TelaAviso
        alerta
        titulo="Não conseguimos abrir esta página"
        acoes={
          <>
            <button type="button" onClick={() => retry()} className={botao.primario}>
              Tentar de novo
            </button>
            <Link href="/" className={botao.secundario}>
              Ir para a página inicial
            </Link>
          </>
        }
      >
        <p>Algo falhou do nosso lado ou na sua conexão. Confira a internet e tente de novo.</p>
        <p>Se você abriu um link enviado pelo consultório e o erro continuar, avise quem enviou.</p>
      </TelaAviso>
    </PaginaAviso>
  );
}
