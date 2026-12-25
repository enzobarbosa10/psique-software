// Moldura da tela de login
import Link from "next/link";
import { SITE } from "@/config/site";

export function TelaAcesso({
  titulo,
  subtitulo,
  children,
  rodape,
}: {
  titulo: string;
  subtitulo?: React.ReactNode;
  children: React.ReactNode;
  rodape?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-[72px] w-full max-w-[1440px] items-center px-5 sm:px-14">
        <Link href="/" translate="no" className="font-display text-[28px] font-extrabold tracking-[-0.03em]">
          {SITE.name}
        </Link>
      </header>
      <main id="conteudo" className="mx-auto w-full max-w-[440px] flex-1 px-5 pb-16 pt-6 sm:pt-12">
        <h1 className="font-display text-[40px] font-extrabold leading-[1.02] tracking-[-0.03em]">{titulo}</h1>
        {subtitulo && <p className="mt-2 text-lg text-ink-soft">{subtitulo}</p>}
        <div className="mt-7">{children}</div>
        <div className="mt-8 border-t border-linha pt-6 text-[15px]">
          {rodape}
          <Link href="/privacidade" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            Política de privacidade
          </Link>
        </div>
      </main>
    </div>
  );
}
