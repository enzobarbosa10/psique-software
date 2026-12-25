// Lista de documentos emitidos, usada na ficha do paciente e na sessão
import Link from "next/link";
import { Selo } from "@/components/app/ui";
import { dataNumerica } from "@/lib/datas";

export type LinhaDocumento = { id: string; titulo: string; emitido_em: string; cancelado_em: string | null };

export function ListaDocumentos({ documentos }: { documentos: LinhaDocumento[] }) {
  return (
    <ul className="divide-y divide-linha">
      {documentos.map((d) => (
        <li key={d.id}>
          <Link href={`/app/documentos/${d.id}`} className="flex min-h-12 items-center gap-3 py-2 hover:text-tinta">
            <span className="min-w-0 flex-1">
              <span className="block break-words font-semibold">{d.titulo}</span>
              <span className="tabular block text-sm text-ink-soft">{dataNumerica(d.emitido_em)}</span>
            </span>
            {d.cancelado_em && <Selo tipo="cancelada">Cancelado</Selo>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
