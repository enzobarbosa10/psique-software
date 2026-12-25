"use client";

// O formulário que o paciente responde pelo link, pensado para o celular.
import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { CircleCheck } from "lucide-react";
import { Campo, CampoTexto, botao } from "@/components/app/ui";
import { falha } from "@/lib/estado";
import { ERRO_ENVIO, MAX_RESPOSTA, type EstadoResposta, type Pergunta } from "@/lib/formularios";

type Acao = (e: EstadoResposta, fd: FormData) => Promise<EstadoResposta>;

export function Questionario({ perguntas, profissional, acao }: { perguntas: Pergunta[]; profissional: string; acao: Acao }) {
  const [estado, despachar, pendente] = useActionState<EstadoResposta, FormData>(async (anterior, fd) => {
    try {
      return await acao(anterior, fd);
    } catch {
      // Sem internet a chamada estoura: sem isto, a tela de erro tomaria o lugar das respostas
      return falha(ERRO_ENVIO);
    }
  }, {});
  const [mexeu, setMexeu] = useState(false);
  // Campos mexidos desde o último envio: deixam de aparecer como errados
  const [mudados, setMudados] = useState<{ estado: EstadoResposta; nomes: string[] }>({ estado, nomes: [] });
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const aviso = useRef<HTMLParagraphElement>(null);
  const pronto = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (estado.ok) pronto.current?.focus();
    if (!estado.erro) return;
    // Os campos estão na ordem da tela: o foco vai para o primeiro com problema
    const campo = [...(form.current?.elements ?? [])].find(
      (c): c is HTMLInputElement => "name" in c && !!estado.campos?.[String(c.name)],
    );
    (campo ?? aviso.current)?.focus();
  }, [estado]);

  // Nada fica salvo no aparelho (pode ser de outra pessoa), então avisa antes de sair sem enviar
  const avisarSaida = mexeu && !estado.ok;
  useEffect(() => {
    if (!avisarSaida) return;
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", segurar);
    return () => window.removeEventListener("beforeunload", segurar);
  }, [avisarSaida]);

  if (estado.ok)
    return (
      <div ref={pronto} tabIndex={-1} role="status" className="rounded-[14px] bg-tinta-clara p-5 outline-none sm:p-6">
        <CircleCheck aria-hidden className="size-8 text-tinta" />
        <p className="mt-3 font-display text-[28px] font-extrabold leading-tight tracking-[-0.02em]">{estado.ok}</p>
        <p className="mt-2 text-ink-soft">{profissional} já pode ler. Pode fechar esta página.</p>
      </div>
    );

  const erroDe = (nome: string) =>
    mudados.estado === estado && mudados.nomes.includes(nome) ? undefined : estado.campos?.[nome];
  const erroAceite = erroDe("aceite");

  return (
    <form
      ref={form}
      noValidate
      className="space-y-7"
      onChange={(e) => {
        setMexeu(true);
        const { name } = e.target as unknown as HTMLInputElement;
        if (erroDe(name)) setMudados((m) => ({ estado, nomes: m.estado === estado ? [...m.nomes, name] : [name] }));
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => despachar(fd));
      }}
    >
      <p className="rounded-controle bg-tinta-clara px-3.5 py-2.5 text-[15px] font-semibold">
        Responda e envie de uma vez: se você fechar a página antes de enviar, as respostas se perdem.
      </p>
      {perguntas.map((q, i) => {
        const rotulo = `${i + 1}. ${q.texto}`;
        const nome = `r_${q.id}`;
        const erro = erroDe(nome);
        const varias = q.tipo === "varias";
        const instrucao = [varias && "Marque quantas quiser.", q.obrigatoria && "Precisa de resposta."].filter(Boolean).join(" ");
        // O erro entra na dica, que já está ligada ao campo por aria-describedby
        const dica =
          instrucao || erro ? (
            <>
              {instrucao}
              {erro && <Erro>{erro}</Erro>}
            </>
          ) : undefined;
        const comum = { rotulo, name: nome, dica, required: q.obrigatoria, "aria-invalid": !!erro };
        if (q.tipo === "curta") return <Campo key={q.id} {...comum} maxLength={300} autoComplete="off" />;
        if (q.tipo === "longa") return <CampoTexto key={q.id} {...comum} rows={4} maxLength={MAX_RESPOSTA} />;
        const idDica = dica ? `${id}-${q.id}` : undefined;
        return (
          <fieldset
            key={q.id}
            aria-describedby={idDica}
            // Só o grupo de uma escolha aceita estes estados; no de várias, eles vão em cada caixa
            {...(!varias && { role: "radiogroup", "aria-invalid": !!erro, "aria-required": q.obrigatoria })}
          >
            <legend className="mb-1.5 text-[15px] font-semibold">{rotulo}</legend>
            {dica && (
              <p id={idDica} className="mb-2 text-sm text-ink-soft">
                {dica}
              </p>
            )}
            <div className="space-y-2">
              {q.opcoes.map((o) => (
                <label
                  key={o}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-controle border-2 bg-white px-3.5 py-2 has-checked:border-ink ${
                    erro ? "border-[#b3261e]" : "border-linha"
                  }`}
                >
                  <input
                    type={varias ? "checkbox" : "radio"}
                    name={nome}
                    value={o}
                    aria-invalid={varias ? !!erro : undefined}
                    aria-describedby={erro ? idDica : undefined}
                    className="size-5 shrink-0 accent-ink"
                  />
                  <span className="min-w-0">{o}</span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}

      <div className="border-t border-linha pt-6">
        <label className="flex min-h-11 cursor-pointer gap-3 text-[15px] leading-snug">
          <input
            type="checkbox"
            name="aceite"
            required
            aria-invalid={!!erroAceite}
            aria-describedby={erroAceite ? `${id}-aceite` : undefined}
            className="mt-0.5 size-5 shrink-0 accent-ink"
          />
          <span className="min-w-0">
            Concordo que {profissional} receba e guarde estas respostas, que podem incluir dados de saúde, para o meu
            atendimento ou o da pessoa por quem sou responsável.
          </span>
        </label>
        {erroAceite && (
          <p id={`${id}-aceite`} className="mt-1 text-sm">
            <Erro>{erroAceite}</Erro>
          </p>
        )}
        {/* Em outra aba, para não perder as respostas */}
        <a
          href="/privacidade#paciente"
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-flex min-h-11 items-center text-[15px] font-semibold underline"
        >
          Como seus dados são usados (abre em outra aba)
        </a>
      </div>
      <p
        ref={aviso}
        tabIndex={-1}
        aria-live="polite"
        className={estado.erro ? "rounded-controle bg-[#fde8e6] px-3 py-2 text-[15px] font-semibold text-[#8c1d15] outline-none" : "sr-only"}
      >
        {estado.erro ?? ""}
      </p>
      <button type="submit" disabled={pendente} className={`${botao.primario} w-full`}>
        {pendente ? "Enviando…" : "Enviar respostas"}
      </button>
      <p className="text-center text-sm text-ink-soft">Depois de enviar, não dá para mudar as respostas por aqui.</p>
    </form>
  );
}

function Erro({ children }: { children: string }) {
  return <span className="block font-semibold text-[#8c1d15]">{children}</span>;
}
