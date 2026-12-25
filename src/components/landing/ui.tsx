// Peças pequenas reaproveitadas na landing: chamada principal, selo de situação e título de seção.
import { WaitlistForm } from "@/components/landing/waitlist-form";

export const buttonClass =
  "inline-flex min-h-14 items-center justify-center rounded-controle bg-ink px-7 text-lg font-bold text-white transition-colors duration-150 hover:bg-tinta";

// Chamada principal: pede um convite. Quando houver cadastro, troque aqui (veja a trava em src/config/site.ts).
export function Signup() {
  return <WaitlistForm />;
}

// Cheio = já funciona; tracejado = ainda não existe. A palavra vai junto, sem depender da cor.
export function StatusTag({ available }: { available: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-controle border-2 border-ink px-2 font-sans text-[15px] font-bold leading-6 tracking-normal ${
        available ? "bg-ink text-white" : "border-dashed text-ink"
      }`}
    >
      {available ? "Pronto" : "Em breve"}
    </span>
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
