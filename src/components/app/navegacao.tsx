"use client";

// Menu do sistema: abas no rodapé do celular (alcance do polegar) e links no topo do computador.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, MessageSquare, Settings, Users, Wallet } from "lucide-react";

export const ITENS = [
  { href: "/app", rotulo: "Agenda", Icone: CalendarDays },
  { href: "/app/pacientes", rotulo: "Pacientes", Icone: Users },
  { href: "/app/financeiro", rotulo: "Financeiro", Icone: Wallet },
  { href: "/app/ajustes", rotulo: "Ajustes", Icone: Settings },
];

function ativo(pathname: string, href: string) {
  if (href === "/app") return pathname === "/app" || /^\/app\/(sessoes|folgas)/.test(pathname);
  // Plano e modelos são abertos a partir de Ajustes; documentos e respostas, da ficha do paciente
  if (href === "/app/ajustes" && /^\/app\/(plano|modelos|dados)/.test(pathname)) return true;
  if (href === "/app/pacientes" && /^\/app\/(documentos|formularios)/.test(pathname)) return true;
  return pathname.startsWith(href);
}

export function NavTopo() {
  const pathname = usePathname();
  return (
    <ul className="flex gap-1">
      {ITENS.map(({ href, rotulo }) => {
        const atual = ativo(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={atual ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-controle px-3.5 text-[16px] font-semibold transition-colors ${
                atual ? "bg-ink text-white" : "text-ink hover:bg-tinta-clara"
              }`}
            >
              {rotulo}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// Leva para o feedback dizendo de qual tela a pessoa veio, sem o código do paciente ou da sessão
export function LinkFeedback() {
  const tela = usePathname().replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, "[id]");
  return (
    <Link
      href={tela === "/app/feedback" ? tela : `/app/feedback?de=${encodeURIComponent(tela)}`}
      className="inline-flex min-h-11 items-center gap-2 rounded-controle px-3 text-[15px] font-semibold text-ink-soft hover:bg-tinta-clara hover:text-ink"
    >
      <MessageSquare aria-hidden className="size-[18px]" />
      Feedback
    </Link>
  );
}

export function NavRodape() {
  const pathname = usePathname();
  return (
    <ul className="grid grid-cols-4">
      {ITENS.map(({ href, rotulo, Icone }) => {
        const atual = ativo(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={atual ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[13px] font-bold ${
                atual ? "text-ink" : "text-ink-soft"
              }`}
            >
              <span
                className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                  atual ? "bg-tinta-clara" : ""
                }`}
              >
                <Icone aria-hidden className="size-[22px]" strokeWidth={atual ? 2.4 : 1.9} />
              </span>
              {rotulo}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
