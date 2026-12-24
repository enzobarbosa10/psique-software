// Peças visuais do sistema: botões, campos, selos de status, cartões e títulos.
// Mesmo vocabulário da landing: tinta escura, parede clara, verde de consultório.
import Link from "next/link";
import { useId } from "react";

export const botao = {
  primario:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-controle bg-ink px-5 text-base font-bold text-white transition-colors duration-150 hover:bg-tinta disabled:opacity-60",
  secundario:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-controle border-2 border-ink bg-white px-5 text-base font-bold text-ink transition-colors duration-150 hover:bg-tinta-clara disabled:opacity-60",
  perigo:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-controle border-2 border-[#b3261e] bg-white px-5 text-base font-bold text-[#8c1d15] transition-colors duration-150 hover:bg-[#fde8e6] disabled:opacity-60",
  discreto:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-controle px-3 text-base font-semibold text-ink underline decoration-2 underline-offset-4 hover:text-tinta",
};

export const campoClasse =
  "block min-h-12 w-full rounded-controle border-2 border-linha bg-white px-3.5 text-base text-ink transition-colors placeholder:text-ink-soft/70 hover:border-ink-soft focus:border-ink aria-[invalid=true]:border-[#b3261e]";

type CampoProps = {
  rotulo: string;
  dica?: React.ReactNode;
  className?: string;
} & React.InputHTMLAttributes<HTMLInputElement>;

export function Campo({ rotulo, dica, className = "", ...input }: CampoProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">
        {rotulo}
        {input.required && <span className="sr-only"> (obrigatório)</span>}
      </label>
      <input id={id} aria-describedby={dica ? `${id}-dica` : undefined} className={campoClasse} {...input} />
      {dica && (
        <p id={`${id}-dica`} className="mt-1.5 text-sm text-ink-soft">
          {dica}
        </p>
      )}
    </div>
  );
}

export function CampoTexto({
  rotulo,
  dica,
  className = "",
  ...area
}: { rotulo: string; dica?: React.ReactNode; className?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">
        {rotulo}
      </label>
      <textarea
        id={id}
        aria-describedby={dica ? `${id}-dica` : undefined}
        className={`${campoClasse} py-3 leading-relaxed`}
        {...area}
      />
      {dica && (
        <p id={`${id}-dica`} className="mt-1.5 text-sm text-ink-soft">
          {dica}
        </p>
      )}
    </div>
  );
}

export function CampoEscolha({
  rotulo,
  dica,
  className = "",
  children,
  ...select
}: { rotulo: string; dica?: React.ReactNode; className?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">
        {rotulo}
      </label>
      <select id={id} aria-describedby={dica ? `${id}-dica` : undefined} className={`${campoClasse} pr-8`} {...select}>
        {children}
      </select>
      {dica && (
        <p id={`${id}-dica`} className="mt-1.5 text-sm text-ink-soft">
          {dica}
        </p>
      )}
    </div>
  );
}

// Selos de status: a cor carrega o sentido, o texto sempre diz o estado
const SELOS: Record<string, string> = {
  agendada: "border border-ink/25 bg-white text-ink",
  realizada: "bg-tinta-clara text-tinta",
  faltou: "bg-ocupada text-ink",
  cancelada: "bg-piso text-ink-soft line-through decoration-1",
  pago: "bg-tinta-clara text-tinta",
  pendente: "bg-gratis text-ink",
  link: "border border-ink/25 bg-white text-ink-soft",
  arquivada: "bg-piso text-ink-soft",
};

export function Selo({ tipo, children }: { tipo: keyof typeof SELOS | string; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[13px] font-bold ${SELOS[tipo] ?? SELOS.agendada}`}
    >
      {children}
    </span>
  );
}

export function Cartao({
  titulo,
  acao,
  children,
  className = "",
  id,
}: {
  titulo?: React.ReactNode;
  acao?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-20 rounded-[14px] border border-linha bg-white p-4 sm:p-5 ${className}`}>
      {(titulo || acao) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {titulo && <h2 className="font-display text-xl font-bold tracking-[-0.02em]">{titulo}</h2>}
          {acao}
        </div>
      )}
      {children}
    </section>
  );
}

export function Cabecalho({
  titulo,
  subtitulo,
  voltar,
  acoes,
}: {
  titulo: React.ReactNode;
  subtitulo?: React.ReactNode;
  voltar?: { href: string; rotulo: string };
  acoes?: React.ReactNode;
}) {
  return (
    <header className="mb-5 sm:mb-7">
      {voltar && (
        <Link
          href={voltar.href}
          className="-ml-1 mb-2 inline-flex min-h-11 items-center gap-1 px-1 text-[15px] font-semibold text-ink-soft hover:text-ink"
        >
          <span aria-hidden>←</span> {voltar.rotulo}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-balance break-words font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-[40px]">
            {titulo}
          </h1>
          {subtitulo && <p className="mt-1.5 text-ink-soft">{subtitulo}</p>}
        </div>
        {/* No celular os botões ocupam a linha toda */}
        {acoes && <div className="flex w-full flex-wrap gap-2 *:[a]:flex-1 *:[a]:whitespace-nowrap sm:w-auto sm:*:[a]:flex-none">{acoes}</div>}
      </div>
    </header>
  );
}

export function Vazio({ children, acao }: { children: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border-2 border-dashed border-ink/20 px-5 py-8 text-center">
      <p className="mx-auto max-w-[44ch] text-pretty text-ink-soft">{children}</p>
      {acao && <div className="mt-4">{acao}</div>}
    </div>
  );
}

export function EmBreve() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border border-ink/25 px-2.5 py-0.5 text-[13px] font-bold text-ink-soft">
      Em breve
    </span>
  );
}

// Esqueleto enquanto a página carrega
export function Carregando({ rotulo = "Carregando…" }: { rotulo?: string }) {
  return (
    <div role="status" className="animate-pulse space-y-3 motion-reduce:animate-none">
      <span className="sr-only">{rotulo}</span>
      <div className="h-10 w-2/3 max-w-sm rounded-controle bg-piso" />
      <div className="h-5 w-1/2 max-w-xs rounded-controle bg-piso/70" />
      <div className="mt-6 h-40 rounded-[14px] bg-white" />
      <div className="h-24 rounded-[14px] bg-white" />
    </div>
  );
}
