// O que falta para a conta funcionar por inteiro. Fica na agenda até concluir ou ela dispensar.
import Link from "next/link";
import { dispensarPassos } from "@/actions/novidades";
import { Enviar, Formulario } from "@/components/app/formulario";
import { Cartao } from "@/components/app/ui";

export type Passo = { feito: boolean; href: string; texto: string };

export function PrimeirosPassos({ passos }: { passos: Passo[] }) {
  const feitos = passos.filter((p) => p.feito).length;
  return (
    <Cartao
      titulo="Primeiros passos"
      acao={
        <span className="tabular text-[15px] font-semibold text-ink-soft">
          {feitos} de {passos.length}
        </span>
      }
      className="mb-5"
    >
      <ol>
        {passos.map((p) => (
          <li key={p.href} className="flex min-h-11 items-start gap-3 py-1.5">
            <span
              aria-hidden
              className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                p.feito ? "border-tinta bg-tinta text-white" : "border-ink/30"
              }`}
            >
              {p.feito ? "✓" : ""}
            </span>
            {p.feito ? (
              <span className="text-ink-soft line-through decoration-1">
                <span className="sr-only">Feito: </span>
                {p.texto}
              </span>
            ) : (
              <Link href={p.href} className="-my-1.5 flex min-h-11 flex-1 items-center font-semibold underline decoration-2 underline-offset-4">
                {p.texto}
              </Link>
            )}
          </li>
        ))}
      </ol>
      <Formulario acao={dispensarPassos} className="-mb-2 -ml-3 mt-1">
        <Enviar variante="discreto" enviando="Dispensando…">
          Dispensar esta lista
        </Enviar>
      </Formulario>
    </Cartao>
  );
}
