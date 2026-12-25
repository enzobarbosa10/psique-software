"use client";

// Versões anteriores de um registro. O texto de cada uma só é buscado quando ela abre.
import { useState } from "react";
import { lerVersao } from "@/actions/prontuario";

export function Versoes({ versoes }: { versoes: { id: number; titulo: string; data: string }[] }) {
  return (
    <ol className="divide-y divide-linha">
      {versoes.map((v) => (
        <li key={v.id}>
          <Versao {...v} />
        </li>
      ))}
    </ol>
  );
}

function Versao({ id, titulo, data }: { id: number; titulo: string; data: string }) {
  const [lida, setLida] = useState<{ conteudo?: string; erro?: string }>({});

  async function abrir() {
    if (lida.conteudo != null) return;
    setLida({});
    setLida(await lerVersao(id).catch(() => ({ erro: "Não foi possível abrir esta versão. Confira a conexão e tente de novo." })));
  }

  return (
    <details onToggle={(e) => e.currentTarget.open && void abrir()}>
      <summary className="flex min-h-12 cursor-pointer items-center py-2 font-semibold">{titulo}</summary>
      <div className="pb-4" aria-live="polite">
        <p className="tabular text-sm text-ink-soft">Data do registro nesta versão: {data}</p>
        {lida.erro ? (
          <p className="mt-1.5 font-semibold text-[#8c1d15]">
            {lida.erro}{" "}
            <button type="button" className="inline-flex min-h-11 items-center underline" onClick={() => void abrir()}>
              Tentar de novo
            </button>
          </p>
        ) : (
          <p className="mt-1.5 whitespace-pre-wrap break-words leading-relaxed">{lida.conteudo ?? "Abrindo…"}</p>
        )}
      </div>
    </details>
  );
}
