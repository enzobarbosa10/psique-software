"use client";

// Botão que baixa um arquivo e avisa na tela se deu certo. Só salva depois de receber tudo.
import { useState } from "react";
import { Download } from "lucide-react";
import { botao } from "@/components/app/ui";

const FALHA = "O arquivo não foi baixado. Confira sua conexão e tente de novo.";

async function baixar(arquivo: string): Promise<{ erro?: string; ok?: string }> {
  try {
    const r = await fetch(`/app/dados/${arquivo}`, { cache: "no-store" });
    if (r.redirected) return { erro: "Sua sessão terminou. Entre de novo e volte aqui para baixar." };
    const nome = r.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1];
    if (r.status >= 500) return { erro: "Não foi possível ler todos os seus dados, então nenhum arquivo foi gerado. Tente de novo em instantes." };
    if (!r.ok || !nome) return { erro: FALHA };
    const url = URL.createObjectURL(await r.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = nome;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return { ok: "Arquivo pronto. Procure nos downloads do aparelho." };
  } catch {
    return { erro: FALHA };
  }
}

export function Baixar({ arquivo, rotulo }: { arquivo: string; rotulo: string }) {
  const [estado, setEstado] = useState<{ baixando?: boolean; erro?: string; ok?: string }>({});
  return (
    <div>
      <button
        type="button"
        className={`${botao.secundario} w-full sm:w-auto`}
        aria-disabled={estado.baixando}
        onClick={async () => {
          if (estado.baixando) return;
          setEstado({ baixando: true });
          setEstado(await baixar(arquivo));
        }}
      >
        <Download aria-hidden className="size-5 shrink-0" /> {estado.baixando ? "Preparando…" : rotulo}
      </button>
      <p
        role="status"
        className={
          estado.erro
            ? "mt-3 rounded-controle bg-[#fde8e6] px-3 py-2 text-[15px] font-semibold text-[#8c1d15]"
            : estado.ok
              ? "mt-3 text-[15px] font-semibold text-tinta"
              : "sr-only"
        }
      >
        {estado.erro ?? estado.ok ?? (estado.baixando ? "Preparando o arquivo" : "")}
      </p>
    </div>
  );
}
