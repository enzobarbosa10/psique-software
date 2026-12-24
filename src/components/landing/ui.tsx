// Peças pequenas reaproveitadas na landing: chamada principal e título de seção.
import Link from "next/link";
import { SITE } from "@/config/site";
import { WaitlistForm } from "@/components/landing/waitlist-form";

export const buttonClass =
  "inline-flex min-h-14 items-center justify-center rounded-controle bg-ink px-7 text-lg font-bold text-white transition-colors duration-150 hover:bg-tinta";

// Antes da abertura: lista de espera. Depois: cadastro.
export function Signup() {
  if (!SITE.launched) return <WaitlistForm />;
  return (
    <div>
      <Link href="/cadastro" className={`${buttonClass} w-full sm:w-auto`}>
        Criar conta grátis
      </Link>
      <p className="mt-2.5 text-[15px] text-ink-soft">Sem cartão de crédito</p>
    </div>
  );
}

export function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      className="scroll-mt-16 text-balance font-display text-[38px] font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-[56px] lg:text-[64px]"
    >
      {children}
    </h2>
  );
}
