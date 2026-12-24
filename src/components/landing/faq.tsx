"use client";

// FAQ em acordeão: um botão abre/fecha cada resposta.
import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

type Item = { q: string; a: string };

export function Faq({ items }: { items: Item[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();

  return (
    <div className="divide-y-2 divide-ink border-y-2 border-ink">
      {items.map((item, i) => {
        const isOpen = open === i;
        const btnId = `${baseId}-b${i}`;
        const panelId = `${baseId}-p${i}`;
        return (
          <div key={item.q}>
            <h3>
              <button
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-4 py-5 text-left font-display text-xl font-bold hover:underline decoration-2 underline-offset-4 sm:text-2xl"
              >
                {item.q}
                <ChevronDown
                  aria-hidden
                  className={`size-6 shrink-0 transition-transform duration-[250ms] ease-[var(--ease-out-expo)] ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            </h3>
            {/* grid-rows 0fr→1fr anima a altura sem medir com JavaScript */}
            <div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              inert={!isOpen}
              className={`grid transition-[grid-template-rows,opacity] duration-[250ms] ease-[var(--ease-out-expo)] motion-reduce:transition-[opacity] ${
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="max-w-[65ch] pb-6 text-lg leading-relaxed text-ink-soft">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
