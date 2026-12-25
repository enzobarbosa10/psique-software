// Moldura do sistema logado. Não lê a sessão aqui: cada página confere por conta própria,
// e a moldura aparece na hora enquanto os dados carregam.
import { Suspense } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { SITE } from "@/config/site";
import { sair } from "@/actions/auth";
import { AvisoPlano } from "@/components/app/aviso-plano";
import { LinkFeedback, NavRodape, NavTopo } from "@/components/app/navegacao";

export const metadata = { title: { default: "Agenda", template: `%s | ${SITE.name}` }, robots: { index: false } };

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-controle focus:bg-white focus:px-4 focus:py-2"
      >
        Pular para o conteúdo
      </a>
      <header className="print:hidden sticky top-0 z-30 border-b border-linha bg-parede/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-5 md:gap-6">
          <Link href="/app" translate="no" className="mr-auto inline-flex min-h-11 items-center font-display text-[26px] font-extrabold tracking-[-0.03em]">
            {SITE.name}
          </Link>
          <nav aria-label="Principal" className="hidden md:block">
            <Suspense>
              <NavTopo />
            </Suspense>
          </nav>
          <Suspense>
            <LinkFeedback />
          </Suspense>
          <form action={sair}>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center gap-2 rounded-controle px-3 text-[15px] font-semibold text-ink-soft hover:bg-tinta-clara hover:text-ink"
            >
              <LogOut aria-hidden className="size-[18px]" />
              Sair
            </button>
          </form>
        </div>
      </header>

      <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-5 sm:pt-8 md:pb-16 print:max-w-none print:p-0">
        <Suspense fallback={null}>
          <AvisoPlano />
        </Suspense>
        {children}
      </main>

      <nav
        aria-label="Principal"
        className="print:hidden fixed inset-x-0 bottom-0 z-30 border-t border-linha bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <Suspense>
          <NavRodape />
        </Suspense>
      </nav>
    </div>
  );
}
