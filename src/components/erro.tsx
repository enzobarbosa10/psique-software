// Tela de aviso usada quando algo falha ou quando o endereço não existe.
// Sem estado nem efeito: serve tanto no servidor (not-found) quanto no navegador (error).
export function TelaAviso({
  titulo,
  children,
  acoes,
  alerta,
}: {
  titulo: string;
  children: React.ReactNode;
  acoes: React.ReactNode;
  // Troca o conteúdo da tela depois de uma falha: o leitor de tela precisa anunciar
  alerta?: boolean;
}) {
  return (
    <div role={alerta ? "alert" : undefined} className="max-w-xl">
      <h1 className="text-balance font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-[40px]">
        {titulo}
      </h1>
      <div className="mt-3 space-y-3 text-lg leading-relaxed text-ink-soft">{children}</div>
      <div className="mt-6 flex flex-wrap gap-3">{acoes}</div>
    </div>
  );
}

// Fora do sistema não há moldura: centraliza na tela
export function PaginaAviso({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-14">{children}</main>;
}
