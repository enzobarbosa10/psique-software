// Página pública do formulário: só abre com o link, não mostra o nome do paciente
// e não devolve as respostas depois de enviadas.
import type { Metadata } from "next";
import { connection } from "next/server";
import { responder } from "@/actions/responder";
import { Questionario } from "@/components/responder/questionario";
import { SITE } from "@/config/site";
import type { Json } from "@/lib/database.types";
import { comoPerguntas } from "@/lib/formularios";
import { createPublicClient } from "@/lib/supabase/server";

// O endereço é a chave do formulário: não vai para buscadores nem para outros sites
export const metadata: Metadata = { title: "Formulário", robots: { index: false }, referrer: "no-referrer" };

type Aberto = {
  estado: "aberto";
  profissional: string;
  crp: string | null;
  titulo: string;
  introducao: string | null;
  perguntas: Json;
};
type Resposta = Aberto | { estado: "respondido" | "fechado" } | null;

export default async function Page({ params }: PageProps<"/responder/[token]">) {
  const { token } = await params;
  await connection();
  let f: Resposta = null;
  if (/^[0-9a-f]{64}$/.test(token)) {
    const { data, error } = await createPublicClient().rpc("formulario_publico", { p_token: token });
    if (error) {
      console.error("responder.abrir", error.code);
      throw new Error("Não foi possível carregar o formulário.");
    }
    f = data as Resposta;
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <main id="conteudo" className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16 pt-8 [overflow-wrap:anywhere] sm:pt-14">
        {f?.estado === "aberto" ? (
          <>
            <h1 className="text-balance break-words font-display text-[36px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-[48px]">
              {f.titulo}
            </h1>
            <p className="mt-2 text-ink-soft">
              Enviado por {f.profissional || "seu consultório"}
              {f.crp && ` · CRP ${f.crp}`}
            </p>
            {f.introducao && <p className="mt-4 max-w-[60ch] whitespace-pre-line text-lg leading-relaxed">{f.introducao}</p>}
            <div className="mt-8 sm:mt-10">
              <Questionario
                perguntas={comoPerguntas(f.perguntas)}
                profissional={f.profissional || "o consultório"}
                acao={responder.bind(null, token)}
              />
            </div>
          </>
        ) : (
          <>
            <h1 className="text-balance font-display text-[36px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-[48px]">
              {f?.estado === "respondido" ? "Este formulário já foi respondido" : "Este link não está mais disponível"}
            </h1>
            <p className="mt-4 text-lg text-ink-soft">
              {f?.estado === "respondido"
                ? "As respostas já chegaram. Se quiser mudar algo, fale direto com o consultório."
                : "Ele pode ter vencido ou sido cancelado. Peça um novo ao consultório."}
            </p>
          </>
        )}
      </main>
      <footer className="border-t border-linha px-5 py-6 text-center text-sm text-ink-soft">
        Formulário enviado com o{" "}
        <span className="font-semibold" translate="no">
          {SITE.name}
        </span>
        . Só o consultório lê as respostas.
      </footer>
    </div>
  );
}
