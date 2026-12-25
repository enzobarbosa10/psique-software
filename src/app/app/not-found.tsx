import Link from "next/link";
import { botao } from "@/components/app/ui";
import { TelaAviso } from "@/components/erro";

export default function NotFound() {
  return (
    <TelaAviso
      titulo="Não encontramos esta página"
      acoes={
        <>
          <Link href="/app" className={botao.primario}>
            Voltar para a agenda
          </Link>
          <Link href="/app/pacientes" className={botao.secundario}>
            Ver pacientes
          </Link>
        </>
      }
    >
      <p>O endereço está errado ou o que você procura foi apagado.</p>
    </TelaAviso>
  );
}
