"use client";

// Monta as perguntas de um formulário: acrescentar, mudar o tipo, reordenar e remover.
// O resultado vai num campo escondido, em JSON, e é conferido de novo no servidor.
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Campo, CampoEscolha, CampoTexto, botao } from "@/components/app/ui";
import { MAX_PERGUNTAS, TIPOS_PERGUNTA, type Pergunta, type TipoPergunta } from "@/lib/formularios";

const icone =
  "inline-flex size-11 items-center justify-center rounded-controle text-ink-soft hover:bg-tinta-clara hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent";

export function EditorPerguntas({ iniciais }: { iniciais: Pergunta[] }) {
  const [originais] = useState(iniciais);
  const [perguntas, setPerguntas] = useState(originais);
  const [aviso, setAviso] = useState("");
  const lista = useRef<HTMLOListElement>(null);
  const adicionar = useRef<HTMLButtonElement>(null);
  // O que recebe o foco depois de acrescentar, mover ou remover
  const focar = useRef<{ i: number; alvo: "texto" | "subir" | "descer" | "cartao" } | null>(null);
  useAvisoDeSaida(lista, perguntas !== originais);

  useEffect(() => {
    if (!focar.current) return;
    const { i, alvo } = focar.current;
    focar.current = null;
    const cartao = lista.current?.children[i] as HTMLElement | undefined;
    if (!cartao) adicionar.current?.focus();
    else if (alvo === "cartao") cartao.focus();
    else if (alvo === "texto") cartao.querySelector("input")?.focus();
    else {
      // Na ponta da lista a seta usada fica desligada: o foco passa para a outra
      const seta = cartao.querySelector<HTMLButtonElement>(`[data-seta="${alvo}"]:enabled`);
      (seta ?? cartao.querySelector<HTMLButtonElement>("[data-seta]:enabled"))?.focus();
    }
  }, [perguntas]);

  const mudar = (i: number, parte: Partial<Pergunta>) =>
    setPerguntas((ps) => ps.map((p, j) => (j === i ? { ...p, ...parte } : p)));

  function mover(i: number, para: number) {
    focar.current = { i: para, alvo: para < i ? "subir" : "descer" };
    setPerguntas((ps) => {
      const nova = [...ps];
      [nova[i], nova[para]] = [nova[para], nova[i]];
      return nova;
    });
    setAviso(`A pergunta ${i + 1} agora é a ${para + 1}.`);
  }

  function remover(i: number) {
    // Vai para a que ocupou o lugar, sem abrir o teclado do celular
    focar.current = { i: Math.min(i, perguntas.length - 2), alvo: "cartao" };
    setPerguntas((ps) => ps.filter((_, j) => j !== i));
    setAviso(`Pergunta ${i + 1} removida. Total: ${perguntas.length - 1}.`);
  }

  function acrescentar() {
    focar.current = { i: perguntas.length, alvo: "texto" };
    const id = `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    setPerguntas((ps) => [...ps, { id, texto: "", tipo: "longa", opcoes: [], obrigatoria: false }]);
  }

  return (
    <div>
      <input type="hidden" name="perguntas" value={JSON.stringify(perguntas)} />
      <h2 className="font-display text-xl font-bold">Perguntas</h2>
      <p aria-live="polite" className="sr-only">
        {aviso}
      </p>
      <ol ref={lista} className="mt-3 space-y-3">
        {perguntas.map((p, i) => (
          <li key={p.id} tabIndex={-1} className="rounded-controle bg-parede p-3 sm:p-4">
            <Campo
              rotulo={`Pergunta ${i + 1}`}
              value={p.texto}
              maxLength={300}
              onChange={(e) => mudar(i, { texto: e.target.value })}
            />
            <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
              <CampoEscolha
                rotulo="Tipo"
                aria-label={`Tipo da pergunta ${i + 1}`}
                className="w-full sm:w-60"
                value={p.tipo}
                onChange={(e) => mudar(i, { tipo: e.target.value as TipoPergunta })}
              >
                {Object.entries(TIPOS_PERGUNTA).map(([v, r]) => (
                  <option key={v} value={v}>
                    {r}
                  </option>
                ))}
              </CampoEscolha>
              <label className="flex min-h-12 cursor-pointer items-center gap-2.5 font-semibold">
                <input
                  type="checkbox"
                  aria-label={`Obrigatória, pergunta ${i + 1}`}
                  checked={p.obrigatoria}
                  onChange={(e) => mudar(i, { obrigatoria: e.target.checked })}
                  className="size-5 accent-ink"
                />
                Obrigatória
              </label>
              <div className="ml-auto flex">
                <button
                  type="button"
                  data-seta="subir"
                  className={icone}
                  disabled={i === 0}
                  aria-label={`Subir pergunta ${i + 1}`}
                  onClick={() => mover(i, i - 1)}
                >
                  <ArrowUp aria-hidden className="size-5" />
                </button>
                <button
                  type="button"
                  data-seta="descer"
                  className={icone}
                  disabled={i === perguntas.length - 1}
                  aria-label={`Descer pergunta ${i + 1}`}
                  onClick={() => mover(i, i + 1)}
                >
                  <ArrowDown aria-hidden className="size-5" />
                </button>
                <button type="button" className={icone} aria-label={`Remover pergunta ${i + 1}`} onClick={() => remover(i)}>
                  <Trash2 aria-hidden className="size-5" />
                </button>
              </div>
            </div>
            {(p.tipo === "escolha" || p.tipo === "varias") && (
              <CampoTexto
                rotulo="Opções, uma por linha"
                aria-label={`Opções, uma por linha, pergunta ${i + 1}`}
                className="mt-3"
                rows={4}
                value={p.opcoes.join("\n")}
                onChange={(e) => mudar(i, { opcoes: e.target.value.split("\n") })}
              />
            )}
          </li>
        ))}
      </ol>
      {perguntas.length < MAX_PERGUNTAS ? (
        <button ref={adicionar} type="button" className={`${botao.secundario} mt-3`} onClick={acrescentar}>
          <Plus aria-hidden className="size-5" /> Adicionar pergunta
        </button>
      ) : (
        <p className="mt-3 text-[15px] text-ink-soft">Você chegou ao limite de {MAX_PERGUNTAS} perguntas.</p>
      )}
    </div>
  );
}

// Avisa antes de perder mudanças em qualquer campo do formulário onde o editor está
function useAvisoDeSaida(dentro: React.RefObject<HTMLElement | null>, mudouPerguntas: boolean) {
  const [digitou, setDigitou] = useState(false);
  const mudou = digitou || mudouPerguntas;

  useEffect(() => {
    const form = dentro.current?.closest("form");
    const marcar = () => setDigitou(true);
    form?.addEventListener("input", marcar);
    return () => form?.removeEventListener("input", marcar);
  }, [dentro]);

  useEffect(() => {
    if (!mudou) return;
    // Fechar ou recarregar a página
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault();
    // Links do próprio sistema trocam de página sem recarregar, então o navegador não avisa
    const clicar = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (!link?.href || link.target === "_blank" || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (link.getAttribute("href")?.startsWith("#")) return;
      if (window.confirm("Sair sem salvar? As mudanças neste formulário vão se perder.")) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("beforeunload", segurar);
    window.addEventListener("click", clicar, true);
    return () => {
      window.removeEventListener("beforeunload", segurar);
      window.removeEventListener("click", clicar, true);
    };
  }, [mudou]);
}
