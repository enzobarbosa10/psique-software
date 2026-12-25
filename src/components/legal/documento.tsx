// Moldura das páginas legais: aviso de versão preliminar, sumário e seções com endereço próprio.
import Link from "next/link";
import { Medicao } from "@/components/medicao";
import { SITE } from "@/config/site";
import { ATUALIZADO_EM, LEGAL, PRELIMINAR } from "@/content/legal";

export type Secao = { id: string; titulo: string; corpo: React.ReactNode };

export function Documento({
  titulo,
  resumo,
  secoes,
  outra,
}: {
  titulo: string;
  resumo: string;
  secoes: Secao[];
  outra: { href: string; rotulo: string };
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      {process.env.VERCEL_ENV === "production" && <Medicao />}
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-controle focus:bg-white focus:px-4 focus:py-2"
      >
        Pular para o conteúdo
      </a>
      <header className="mx-auto flex h-[72px] w-full max-w-3xl items-center px-5">
        <Link href="/" translate="no" className="py-1 font-display text-[28px] font-extrabold tracking-[-0.03em]">
          {SITE.name}
        </Link>
      </header>
      <main id="conteudo" className="mx-auto w-full max-w-3xl flex-1 break-words px-5 pb-16 pt-6 sm:pt-12">
        <h1 className="text-balance font-display text-[38px] font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-[56px]">
          {titulo}
        </h1>
        <p className="mt-4 max-w-[65ch] text-lg leading-relaxed">{resumo}</p>
        <p className="mt-2 text-[15px] text-ink-soft">Atualizado em {ATUALIZADO_EM}.</p>

        {PRELIMINAR && (
          <aside aria-label="Versão preliminar" className="mt-6 rounded-controle border-2 border-ink bg-white p-5">
            <p className="font-display text-xl font-bold">Versão preliminar</p>
            <p className="mt-1 max-w-[65ch]">
              Este texto ainda precisa ser revisado por um advogado. O que falta preencher aparece como{" "}
              <strong>a definir</strong>.
            </p>
          </aside>
        )}

        <nav aria-label="Nesta página" className="mt-8 border-y-2 border-ink py-4">
          <p className="font-display text-xl font-bold">Nesta página</p>
          <ul className="mt-1 sm:columns-2 sm:gap-8">
            {secoes.map((s) => (
              <li key={s.id} className="break-inside-avoid">
                <a href={`#${s.id}`} className="flex min-h-11 items-center underline">
                  {s.titulo}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {secoes.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-titulo`} className="mt-12">
            <h2 id={`${s.id}-titulo`} className="text-balance font-display text-[28px] font-bold leading-[1.1] tracking-[-0.02em]">
              {s.titulo}
            </h2>
            <div className="mt-4 max-w-[65ch] space-y-4 text-lg leading-relaxed [&_a]:underline [&_h3]:pt-2 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-bold [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
              {s.corpo}
            </div>
          </section>
        ))}
      </main>
      <footer className="bg-piso px-5 py-6">
        <ul className="mx-auto flex max-w-3xl flex-wrap gap-x-7 font-semibold">
          <li>
            <Link href="/" className="inline-flex min-h-11 items-center hover:underline">
              Voltar para o início
            </Link>
          </li>
          <li>
            <Link href={outra.href} className="inline-flex min-h-11 items-center hover:underline">
              {outra.rotulo}
            </Link>
          </li>
        </ul>
      </footer>
    </div>
  );
}

// Dado do dono, ou "a definir" enquanto não existir
export function Valor({ de }: { de: "responsavel" | "documento" | "email" | "encarregado" | "prazoGuarda" }) {
  const v = LEGAL[de];
  if (!v) return <strong>a definir</strong>;
  return de === "email" ? <a href={`mailto:${v}`}>{v}</a> : v;
}

export function Contato() {
  return (
    <ul>
      <li>
        Responsável: <Valor de="responsavel" />
      </li>
      <li>
        CPF ou CNPJ: <Valor de="documento" />
      </li>
      <li>
        E-mail: <Valor de="email" />
      </li>
      <li>
        Encarregado pelos dados: <Valor de="encarregado" />
      </li>
    </ul>
  );
}
