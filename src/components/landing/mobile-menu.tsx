"use client";

// Menu do celular: um botão abre a lista de seções. No desktop, o menu fica no cabeçalho.
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";

type Item = { href: string; label: string; external?: boolean };

export function MobileMenu({ items }: { items: Item[] }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Fecha com Esc (devolvendo o foco ao botão) ou ao tocar fora
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="menu-celular"
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        onClick={() => setOpen(!open)}
        className="-mr-2.5 grid size-11 place-items-center rounded-lg text-ink"
      >
        {open ? <X aria-hidden className="size-6" /> : <Menu aria-hidden className="size-6" />}
      </button>
      <nav
        id="menu-celular"
        aria-label="Menu"
        data-open={open}
        // invisible tira do leitor de tela e do Tab quando fechado
        className="absolute inset-x-0 top-full origin-top border-b-2 border-ink bg-white px-5 py-2 transition-[opacity,transform,visibility] duration-200 ease-[var(--ease-out-expo)] data-[open=false]:invisible data-[open=false]:-translate-y-1 data-[open=false]:opacity-0 motion-reduce:translate-y-0"
      >
        <ul className="divide-y-2 divide-piso">
          {items.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                onClick={() => setOpen(false)}
                {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="flex min-h-13 items-center text-lg font-semibold text-ink"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
