"use client";

// Falha numa página do sistema. O menu continua na tela, porque a moldura fica fora daqui.
// O erro não é mostrado nem registrado: a mensagem pode conter dado de paciente.
import Link from "next/link";
import { botao } from "@/components/app/ui";
import { TelaAviso } from "@/components/erro";

export default function Erro({ retry }: { error: unknown; retry: () => void }) {
  return (
    <TelaAviso
      alerta
      titulo="Não conseguimos carregar esta página"
      acoes={
        <>
          <button type="button" onClick={() => retry()} className={botao.primario}>
            Tentar de novo
          </button>
          <Link href="/app" className={botao.secundario}>
            Voltar para a agenda
          </Link>
        </>
      }
    >
      <p>Algo falhou do nosso lado ou na sua conexão. O que já estava salvo continua guardado.</p>
      <p>Confira a internet e tente de novo. Se continuar, espere alguns minutos.</p>
    </TelaAviso>
  );
}
