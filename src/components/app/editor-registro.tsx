"use client";

// Editor do prontuário. Guarda um rascunho no servidor enquanto ela digita (nada fica no aparelho),
// recupera ao abrir e nunca grava por cima de algo que esta tela não viu.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  lerRascunho,
  salvarRascunho,
  type EstadoRegistro,
  type RascunhoAtual,
  type RegistroAtual,
} from "@/actions/prontuario";
import { Campo, CampoTexto, botao } from "@/components/app/ui";
import type { Estado } from "@/lib/estado";

const LIMITE = 50000;
const PAUSA = 2500; // espera depois da última tecla
const MAXIMO = 20000; // digitando sem parar, guarda pelo menos a cada 20 s
const NOVA_TENTATIVA = 15000;
const SEM_RESPOSTA =
  "Não foi possível salvar, mas o texto continua nesta tela. Confira a conexão e se você ainda está com o acesso aberto, e tente de novo.";

type Props = {
  // Onde o rascunho fica guardado: "paciente:<id>", "sessao:<id>" ou "registro:<id>"
  chave: string;
  // salvarRegistro.bind(null, pacienteId, sessaoId) ou editarRegistro.bind(null, pacienteId, registroId)
  acao: (anterior: Estado, dados: FormData) => Promise<EstadoRegistro>;
  // Data inicial, "AAAA-MM-DD"
  data: string;
  // Só em edição: o registro como veio do banco, com atualizado_em sem conversão
  registro?: RegistroAtual;
  // false: usa a data recebida, sem mostrar o campo (tela da sessão)
  mostrarData?: boolean;
  rotulo: string;
  dica?: string;
  linhas?: number;
  botaoSalvar?: string;
  // Para onde ir depois de salvar. Sem isso, continua na tela.
  voltar?: string;
  className?: string;
};

type Outro = RascunhoAtual & { antigo?: boolean };
type Situacao = { tipo: "nada" | "guardando" | "falhou" | "expirou" | "naoLeu" } | { tipo: "guardado"; em: string };

const semCR = (s: string) => s.replace(/\r\n?/g, "\n");
const limpar = (r: RegistroAtual): RegistroAtual => ({ ...r, conteudo: semCR(r.conteudo) });
const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const quando = (iso: string) =>
  `${new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} às ${hora(iso)}`;

export function EditorRegistro({
  chave,
  acao,
  data: dataInicial,
  registro,
  mostrarData = true,
  rotulo,
  dica,
  linhas = 4,
  botaoSalvar = "Salvar registro",
  voltar,
  className = "",
}: Props) {
  const router = useRouter();
  const [aberto, setAberto] = useState(() => (registro ? limpar(registro) : null));
  const [texto, setTexto] = useState(aberto?.conteudo ?? "");
  const [data, setData] = useState(aberto?.data ?? dataInicial);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<Estado>({});
  const [situacao, setSituacao] = useState<Situacao>({ tipo: "nada" });
  const [recuperado, setRecuperado] = useState("");
  const [descartado, setDescartado] = useState("");
  const [outro, setOutro] = useState<Outro | null>(null);
  const [conflito, setConflito] = useState<RegistroAtual | null>(null);
  const avisoRef = useRef<HTMLParagraphElement>(null);

  // O que as funções assíncronas precisam ler na hora, sem esperar a tela desenhar de novo
  const m = useRef({
    aberto,
    texto,
    guardado: "", // texto do rascunho que está no banco ("" = nenhum)
    token: null as string | null, // hora desse rascunho, exatamente como o banco mandou
    tentado: null as string | null, // último envio sem resposta: pode ter chegado ao banco
    outro: null as Outro | null,
    conflito: null as RegistroAtual | null,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
    desde: 0,
    fila: Promise.resolve() as Promise<unknown>, // rascunhos e salvamento, um de cada vez
    salvando: false,
    saindo: false,
    novoId: "",
  });

  useEffect(() => {
    if (aviso.erro) avisoRef.current?.focus();
  }, [aviso]);

  // ---------- Peças ----------

  // Texto igual ao do registro, ou só espaços, não precisa de rascunho
  const paraGuardar = () => {
    const { texto, aberto } = m.current;
    return !texto.trim() || texto === (aberto?.conteudo ?? "") ? "" : texto;
  };
  const sujo = () => paraGuardar() !== m.current.guardado;

  function trocarTexto(t: string) {
    m.current.texto = t;
    setTexto(t);
  }
  function trocarAberto(r: RegistroAtual) {
    m.current.aberto = r;
    setAberto(r);
  }
  function trocarOutro(o: Outro | null) {
    m.current.outro = o;
    setOutro(o);
  }
  function trocarConflito(r: RegistroAtual | null) {
    m.current.conflito = r && limpar(r);
    setConflito(m.current.conflito);
  }

  function naFila<T>(tarefa: () => Promise<T>): Promise<T> {
    const p = m.current.fila.then(tarefa);
    m.current.fila = p.catch(() => {});
    return p;
  }

  // ---------- Rascunho ----------

  function agendar(espera?: number) {
    const agora = Date.now();
    clearTimeout(m.current.timer);
    m.current.desde ||= agora;
    m.current.timer = setTimeout(guardar, espera ?? Math.min(PAUSA, Math.max(0, m.current.desde + MAXIMO - agora)));
  }

  const guardar = (): Promise<boolean> => naFila(enviarRascunho);

  // true quando não há nada na tela que não esteja guardado
  async function enviarRascunho(): Promise<boolean> {
    clearTimeout(m.current.timer);
    m.current.desde = 0;
    if (!sujo()) return true;
    if (m.current.outro || m.current.conflito) return false;
    const conteudo = paraGuardar();
    setSituacao((s) => (s.tipo === "falhou" || s.tipo === "expirou" ? s : { tipo: "guardando" }));
    const r = await salvarRascunho(chave, conteudo, m.current.token, m.current.aberto?.atualizado_em ?? null).catch(
      () => ({ erro: true }) as Awaited<ReturnType<typeof salvarRascunho>>,
    );
    if (r.token) {
      m.current.token = r.token;
      m.current.guardado = conteudo;
      m.current.tentado = null;
      setSituacao(conteudo ? { tipo: "guardado", em: r.token } : { tipo: "nada" });
      if (!sujo()) return true;
      agendar(); // ela continuou digitando durante o envio
      return false;
    }
    if (r.outro) {
      const deles = semCR(r.outro.conteudo);
      // Pode passar por cima se este texto já contém o outro, ou se o outro é um envio daqui mesmo
      if (conteudo.includes(deles) || deles === m.current.tentado) {
        m.current.token = r.outro.atualizado_em;
        m.current.guardado = deles;
        return enviarRascunho();
      }
      trocarOutro({ conteudo: deles, atualizado_em: r.outro.atualizado_em });
      setSituacao({ tipo: "nada" });
      return false;
    }
    if (r.conflito) {
      trocarConflito(r.conflito);
      setSituacao({ tipo: "nada" });
      return false;
    }
    m.current.tentado = conteudo;
    setSituacao({ tipo: r.expirou ? "expirou" : "falhou" });
    agendar(NOVA_TENTATIVA);
    return false;
  }

  // Roda ao abrir e também quando ela volta para uma tela que o Next manteve viva
  async function carregar() {
    const r = await lerRascunho(chave).catch(() => ({ erro: true }) as Awaited<ReturnType<typeof lerRascunho>>);
    const e = m.current;
    // Com texto ainda não guardado, quem resolve é a conferência do próximo envio
    if (sujo() || e.outro || e.conflito) return;
    if (r.rascunho === undefined) return setSituacao({ tipo: r.expirou ? "expirou" : "naoLeu" });
    setSituacao((s) => (s.tipo === "naoLeu" || s.tipo === "expirou" ? { tipo: "nada" } : s));

    if (registro && registro.atualizado_em !== e.aberto?.atualizado_em && !e.guardado) {
      const novo = limpar(registro);
      trocarAberto(novo);
      trocarTexto(novo.conteudo);
      setData(novo.data);
    }
    const token = r.rascunho?.atualizado_em ?? null;
    const conteudo = semCR(r.rascunho?.conteudo ?? "");
    if (token === e.token) return;
    if (!conteudo) {
      // Salvo ou descartado em outra aba: o que está aqui já não é rascunho de nada
      e.token = token;
      e.guardado = "";
      setRecuperado("");
      setSituacao({ tipo: "nada" });
      return trocarTexto(e.aberto?.conteudo ?? "");
    }
    if (e.aberto && Date.parse(token!) <= Date.parse(e.aberto.atualizado_em)) {
      return trocarOutro({ conteudo, atualizado_em: token!, antigo: true });
    }
    e.token = token;
    e.guardado = conteudo;
    if (conteudo === e.texto) return;
    trocarTexto(conteudo);
    setRecuperado(token!);
  }

  // ---------- Entrar e sair da tela ----------

  const versaoRecebida = registro?.atualizado_em;
  useEffect(() => {
    void naFila(carregar);

    const aoFechar = (e: BeforeUnloadEvent) => {
      if (sujo()) e.preventDefault();
    };
    // Trocar de aplicativo no celular pode encerrar a página sem outro aviso
    const aoEsconder = () => {
      if (document.visibilityState === "hidden" && sujo()) void guardar();
    };
    const aoVoltarConexao = () => {
      if (sujo()) void guardar();
    };
    // Links do sistema: guarda antes de sair; se não der, pergunta
    const aoClicar = async (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || (link.target && link.target !== "_self") || link.origin !== location.origin) return;
      if (link.hasAttribute("download") || link.pathname + link.search === location.pathname + location.search) return;
      if (!sujo()) return;
      e.preventDefault();
      if (m.current.saindo) return;
      m.current.saindo = true;
      const destino = link.pathname + link.search + link.hash;
      const guardou = await Promise.race([guardar(), new Promise<false>((ok) => setTimeout(() => ok(false), 4000))]);
      m.current.saindo = false;
      if (guardou || window.confirm("O texto ainda não foi salvo e pode se perder. Sair mesmo assim?")) {
        router.push(destino);
      }
    };
    window.addEventListener("beforeunload", aoFechar);
    window.addEventListener("online", aoVoltarConexao);
    document.addEventListener("visibilitychange", aoEsconder);
    document.addEventListener("click", aoClicar, true);
    return () => {
      window.removeEventListener("beforeunload", aoFechar);
      window.removeEventListener("online", aoVoltarConexao);
      document.removeEventListener("visibilitychange", aoEsconder);
      document.removeEventListener("click", aoClicar, true);
      if (sujo()) void guardar(); // botão voltar do navegador
    };
    // As funções leem tudo de "m"; só uma versão nova do registro pede conferir de novo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, versaoRecebida]);

  // ---------- Botões ----------

  async function enviarRegistro(versao?: string) {
    const e = m.current;
    const dados = new FormData();
    e.novoId ||= typeof crypto.randomUUID === "function" ? crypto.randomUUID() : "";
    dados.set("conteudo", e.texto);
    dados.set("data", data);
    dados.set("chave", chave);
    // Com outro rascunho esperando decisão, salvar não pode apagá-lo
    dados.set("token", e.outro ? "" : (e.token ?? ""));
    if (e.aberto) dados.set("versao", versao ?? e.aberto.atualizado_em);
    else dados.set("id", e.novoId);

    const r = await acao({}, dados).catch((): EstadoRegistro => ({ erro: SEM_RESPOSTA }));
    if (r.conflito) {
      trocarConflito(r.conflito);
      return setAviso({ erro: "Nada foi salvo ainda: este registro mudou em outra aba ou aparelho. Veja abaixo o que fazer." });
    }
    if (!r.salvo) return setAviso({ erro: r.erro ?? SEM_RESPOSTA });

    e.novoId = "";
    if (r.token) {
      // O rascunho do banco está vazio agora, inclusive o de outra aba, se cabia neste texto
      e.token = r.token;
      e.guardado = "";
      e.tentado = null;
      trocarOutro(null);
    }
    if (e.aberto) {
      const salvo = limpar(r.salvo);
      trocarAberto(salvo);
      trocarTexto(salvo.conteudo);
    } else {
      trocarTexto("");
      setData(dataInicial);
    }
    trocarConflito(null);
    setRecuperado("");
    setDescartado("");
    setSituacao({ tipo: "nada" });
    setAviso({ ok: r.ok });
    if (sujo()) agendar(0); // o rascunho não foi apagado junto: tenta de novo
    if (voltar) router.push(voltar);
  }

  async function salvar(versao?: string) {
    if (m.current.salvando) return;
    if (!m.current.texto.trim()) return setAviso({ erro: "Escreva o registro antes de salvar." });
    m.current.salvando = true;
    clearTimeout(m.current.timer);
    setSalvando(true);
    setAviso({});
    // Na fila: nenhum rascunho desta tela sai antes de o registro terminar de salvar
    await naFila(() => enviarRegistro(versao));
    m.current.salvando = false;
    setSalvando(false);
  }

  function descartar() {
    setDescartado(m.current.texto);
    setRecuperado("");
    trocarTexto(m.current.aberto?.conteudo ?? "");
    void guardar();
  }

  function desfazerDescarte() {
    trocarTexto(descartado);
    setDescartado("");
    void guardar();
  }

  function juntarOutro() {
    if (!outro) return;
    const junto = m.current.texto.trim() ? `${m.current.texto.trimEnd()}\n\n${outro.conteudo}` : outro.conteudo;
    if (junto.length > LIMITE) {
      return setAviso({ erro: "Os dois textos juntos passam de 50 mil caracteres. Copie do outro rascunho só o que precisar." });
    }
    trocarTexto(junto);
    assumirOutro(outro);
  }

  function assumirOutro(o: Outro) {
    m.current.token = o.atualizado_em;
    m.current.guardado = o.conteudo;
    trocarOutro(null);
    setAviso({});
    void guardar();
  }

  function ficarComAtual() {
    if (!conflito) return;
    setDescartado(m.current.texto);
    trocarAberto(conflito);
    trocarTexto(conflito.conteudo);
    setData(conflito.data);
    trocarConflito(null);
    setRecuperado("");
    setAviso({});
    void guardar();
  }

  // ---------- Tela ----------

  const falhou = situacao.tipo === "falhou" || situacao.tipo === "expirou" || situacao.tipo === "naoLeu";
  const pequeno = "inline-flex min-h-11 items-center text-[15px] font-semibold underline";

  return (
    <form
      noValidate
      aria-label={rotulo}
      className={`space-y-3 ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        void salvar();
      }}
    >
      {recuperado && (
        <div role="status" className="rounded-controle bg-tinta-clara px-3 py-2 text-[15px]">
          <p>
            Recuperamos o rascunho de {quando(recuperado)}, que ainda não foi salvo no prontuário.
            {mostrarData && " Confira a data antes de salvar."}
          </p>
          <button type="button" className={pequeno} disabled={salvando} onClick={descartar}>
            Descartar rascunho
          </button>
        </div>
      )}
      {descartado && (
        <div role="status" className="rounded-controle bg-piso px-3 py-2 text-[15px]">
          <p>O texto que estava aqui foi descartado.</p>
          <button type="button" className={pequeno} disabled={salvando} onClick={desfazerDescarte}>
            Desfazer
          </button>
        </div>
      )}

      <CampoTexto
        rotulo={rotulo}
        dica={dica}
        name="conteudo"
        rows={linhas}
        maxLength={LIMITE}
        value={texto}
        readOnly={salvando}
        onChange={(e) => {
          trocarTexto(e.target.value);
          if (descartado) setDescartado("");
          if (aviso.ok || aviso.erro) setAviso({});
          agendar();
        }}
        onBlur={(e) => {
          // Indo para o botão de salvar, o próprio registro já leva o texto
          const salvar = e.relatedTarget instanceof HTMLButtonElement && e.relatedTarget.type === "submit";
          if (!salvar && sujo() && !m.current.salvando) void guardar();
        }}
      />

      <p aria-live={falhou ? "polite" : "off"} className={`text-sm ${falhou ? "font-semibold text-[#8c1d15]" : "text-ink-soft"}`}>
        {situacao.tipo === "guardando" && "Salvando rascunho…"}
        {situacao.tipo === "guardado" && `Rascunho salvo às ${hora(situacao.em)}`}
        {situacao.tipo === "falhou" && "O rascunho não foi salvo. Vamos tentar de novo sozinhos; não feche esta tela."}
        {situacao.tipo === "naoLeu" && "Não foi possível conferir se havia um rascunho guardado. Recarregue a página para tentar de novo."}
        {situacao.tipo === "expirou" && (
          <>
            Seu acesso expirou e o rascunho não está sendo salvo. Não feche esta tela:{" "}
            <a href="/login" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline">
              entre de novo em outra aba
            </a>{" "}
            e volte aqui.
          </>
        )}
      </p>

      {outro && (
        <div role="status" className="rounded-controle border-2 border-ink bg-white p-3 text-[15px]">
          <p className="font-semibold">
            {outro.antigo
              ? `Há um rascunho de ${quando(outro.atualizado_em)}, guardado antes da última alteração deste registro.`
              : `Há outro rascunho, de ${quando(outro.atualizado_em)}, feito em outra aba ou aparelho.`}
          </p>
          <p className="mt-1">Enquanto você não escolher, o que digitar aqui não fica guardado como rascunho.</p>
          <Texto titulo="Ver o outro rascunho" conteudo={outro.conteudo} />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={botao.secundario} disabled={salvando} onClick={juntarOutro}>
              Juntar ao meu texto
            </button>
            <button
              type="button"
              className={botao.discreto}
              disabled={salvando}
              onClick={() => {
                if (window.confirm("Descartar o outro rascunho? Ele não poderá ser recuperado.")) assumirOutro(outro);
              }}
            >
              Descartar o outro
            </button>
          </div>
        </div>
      )}

      {conflito && (
        <div role="status" className="rounded-controle border-2 border-[#b3261e] bg-white p-3 text-[15px]">
          <p className="font-semibold">Este registro foi alterado em outra aba ou aparelho depois que você abriu esta tela.</p>
          <p className="mt-1">
            Nada foi sobrescrito e o seu texto continua acima, mas não está guardado. Veja como o registro está agora,
            copie para o seu texto o que faltar e salve por cima. A outra versão fica em Versões anteriores.
          </p>
          <Texto titulo="Ver como está agora" conteudo={conflito.conteudo} />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={botao.secundario} disabled={salvando} onClick={() => void salvar(conflito.atualizado_em)}>
              Salvar o meu por cima
            </button>
            <button type="button" className={botao.discreto} disabled={salvando} onClick={ficarComAtual}>
              Ficar com o que está agora
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        {mostrarData && (
          <Campo
            rotulo="Data"
            name="data"
            type="date"
            className="w-44"
            value={data}
            readOnly={salvando}
            onChange={(e) => setData(e.target.value)}
          />
        )}
        {/* Em conflito, salvar é pelos botões do aviso */}
        <button type="submit" className={botao.primario} disabled={salvando || !!conflito}>
          {salvando ? "Salvando…" : botaoSalvar}
        </button>
      </div>
      <p
        ref={avisoRef}
        tabIndex={-1}
        aria-live="polite"
        className={
          aviso.erro
            ? "rounded-controle bg-[#fde8e6] px-3 py-2 text-[15px] font-semibold text-[#8c1d15] outline-none"
            : aviso.ok
              ? "text-[15px] font-semibold text-tinta"
              : "sr-only"
        }
      >
        {aviso.erro ?? aviso.ok ?? ""}
      </p>
    </form>
  );
}

function Texto({ titulo, conteudo }: { titulo: string; conteudo: string }) {
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline">{titulo}</summary>
      <p className="max-h-80 overflow-y-auto whitespace-pre-wrap break-words border-l-4 border-tinta-clara pl-3 leading-relaxed" tabIndex={0}>
        {conteudo}
      </p>
    </details>
  );
}
