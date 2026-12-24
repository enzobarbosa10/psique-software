// Tela simples para páginas que ainda vão ser construídas.
import Link from "next/link";
import { SITE } from "@/config/site";

export function ComingSoon({ title }: { title: string }) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-5 text-center">
      <h1 className="font-display text-4xl font-extrabold tracking-[-0.03em]">{title}</h1>
      <p className="mt-3 text-ink-soft">
        Esta página da {SITE.name} está sendo preparada e fica pronta em breve.
      </p>
      <Link href="/" className="mt-6 font-semibold underline">
        Voltar para o início
      </Link>
    </main>
  );
}
