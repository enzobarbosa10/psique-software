// Formulários: tipos de pergunta, modelos prontos e conferência do que vem do navegador.
// Só perguntas abertas de anamnese. Testes psicológicos têm uso restrito e não entram aqui.
import type { Json } from "@/lib/database.types";
import type { Estado } from "@/lib/estado";

export const TIPOS_PERGUNTA = {
  curta: "Resposta curta",
  longa: "Resposta longa",
  escolha: "Escolher uma opção",
  varias: "Marcar várias opções",
} as const;

export type TipoPergunta = keyof typeof TIPOS_PERGUNTA;
export type Pergunta = { id: string; texto: string; tipo: TipoPergunta; opcoes: string[]; obrigatoria: boolean };
export type Respostas = Record<string, string | string[]>;
// Retorno do envio do paciente: campos liga o nome de cada campo com problema à mensagem dele
export type EstadoResposta = Estado & { campos?: Record<string, string> };
export type ModeloForm = { titulo: string; introducao: string; perguntas: Pergunta[] };

export const MAX_PERGUNTAS = 60;
export const MAX_RESPOSTA = 5000;
export const ERRO_ENVIO =
  "Não conseguimos enviar agora. Suas respostas continuam na tela: confira a internet e tente de novo em alguns minutos.";

const p = (id: string, texto: string, tipo: TipoPergunta = "longa", opcoes: string[] = [], obrigatoria = false): Pergunta => ({
  id,
  texto,
  tipo,
  opcoes,
  obrigatoria,
});

const INTRO = "Responda com calma e só o que se sentir à vontade para contar. O que ficar em branco, conversamos na sessão.";

export const MODELOS_FORM: Record<"anamnese-adulto" | "anamnese-infantil", ModeloForm> = {
  "anamnese-adulto": {
    titulo: "Anamnese de adulto",
    introducao: INTRO,
    perguntas: [
      p("a1", "O que trouxe você à terapia agora?", "longa", [], true),
      p("a2", "Há quanto tempo isso acontece?", "curta"),
      p("a3", "Você já fez terapia antes? Como foi?"),
      p("a4", "Com quem você mora?", "curta"),
      p("a5", "Qual é a sua ocupação?", "curta"),
      p("a6", "Tem algum problema de saúde ou faz algum tratamento?"),
      p("a7", "Usa algum medicamento? Quais?"),
      p("a8", "Como está o seu sono?", "escolha", ["Durmo bem", "Durmo pouco", "Durmo demais", "Acordo várias vezes"]),
      p("a9", "O que tem sido mais difícil nas últimas semanas?", "varias", [
        "Trabalho ou estudos",
        "Família",
        "Relacionamento",
        "Amizades",
        "Saúde",
        "Dinheiro",
        "Luto ou perda",
      ]),
      p("a10", "Com quem você pode contar quando precisa?"),
      p("a11", "O que você espera da terapia?"),
      p("a12", "Quer contar mais alguma coisa?"),
    ],
  },
  "anamnese-infantil": {
    titulo: "Anamnese infantil (para os responsáveis)",
    introducao: `Para ser respondido pela mãe, pelo pai ou por quem cuida da criança. ${INTRO}`,
    perguntas: [
      p("i1", "Quem está respondendo e qual é o vínculo com a criança?", "curta", [], true),
      p("i2", "O que motivou a procura por atendimento?", "longa", [], true),
      p("i3", "Quando vocês começaram a perceber isso?", "curta"),
      p("i4", "Quem mora com a criança?", "curta"),
      p("i5", "Como foram a gestação e o parto?"),
      p("i6", "Como foi o desenvolvimento: andar, falar, sair das fraldas?"),
      p("i7", "Tem algum problema de saúde, alergia ou usa medicamento?"),
      p("i8", "Como a criança dorme e se alimenta?"),
      p("i9", "Como é na escola: aprendizado, colegas, professores?"),
      p("i10", "Do que ela mais gosta de brincar ou fazer?"),
      p("i11", "Houve alguma mudança importante na família nos últimos tempos?"),
      p("i12", "Quer contar mais alguma coisa?"),
    ],
  },
};

export type BaseForm = keyof typeof MODELOS_FORM;
export const ehBaseForm = (s: string): s is BaseForm => Object.hasOwn(MODELOS_FORM, s);

// Perguntas vindas do banco (já conferidas ao gravar)
export const comoPerguntas = (j: Json) => (Array.isArray(j) ? (j as unknown as Pergunta[]) : []);

// Confere as perguntas montadas no editor
export function lerPerguntas(json: string): { perguntas: Pergunta[] } | { erro: string } {
  let lista: unknown;
  try {
    lista = JSON.parse(json);
  } catch {
    return { erro: "Não foi possível ler as perguntas. Recarregue a página e tente de novo." };
  }
  if (!Array.isArray(lista) || !lista.length) return { erro: "Adicione pelo menos uma pergunta." };
  if (lista.length > MAX_PERGUNTAS) return { erro: `O formulário pode ter até ${MAX_PERGUNTAS} perguntas.` };

  const perguntas: Pergunta[] = [];
  const ids = new Set<string>();
  for (const [i, bruta] of lista.entries()) {
    const q = (bruta ?? {}) as Partial<Record<keyof Pergunta, unknown>>;
    const n = i + 1;
    const id = String(q.id ?? "");
    const texto = String(q.texto ?? "").trim();
    const tipo = String(q.tipo ?? "");
    if (!/^[a-z0-9-]{1,40}$/.test(id) || ids.has(id)) return { erro: "Não foi possível ler as perguntas. Recarregue a página e tente de novo." };
    if (!texto) return { erro: `Escreva a pergunta ${n} ou remova.` };
    if (texto.length > 300) return { erro: `A pergunta ${n} passou de 300 caracteres.` };
    if (!Object.hasOwn(TIPOS_PERGUNTA, tipo)) return { erro: `Escolha o tipo da pergunta ${n}.` };
    const comOpcoes = tipo === "escolha" || tipo === "varias";
    const opcoes = comOpcoes
      ? [...new Set((Array.isArray(q.opcoes) ? q.opcoes : []).map((o) => String(o).trim()).filter(Boolean))]
      : [];
    if (comOpcoes && opcoes.length < 2) return { erro: `A pergunta ${n} precisa de pelo menos duas opções, uma por linha.` };
    if (opcoes.length > 20 || opcoes.some((o) => o.length > 120))
      return { erro: `A pergunta ${n} pode ter até 20 opções de 120 caracteres.` };
    ids.add(id);
    perguntas.push({ id, texto, tipo: tipo as TipoPergunta, opcoes, obrigatoria: q.obrigatoria === true });
  }
  if (JSON.stringify(perguntas).length > 50_000) return { erro: "O formulário ficou grande demais. Divida em dois." };
  return { perguntas };
}

export type Situacao = "aguardando" | "respondido" | "cancelado" | "vencido";
export const SITUACAO: Record<Situacao, string> = {
  aguardando: "Aguardando",
  respondido: "Respondido",
  cancelado: "Cancelado",
  vencido: "Vencido",
};

export function situacao(
  f: { respondido_em: string | null; cancelado_em: string | null; expira_em: string },
  agora: number,
): Situacao {
  if (f.respondido_em) return "respondido";
  if (f.cancelado_em) return "cancelado";
  return new Date(f.expira_em).getTime() <= agora ? "vencido" : "aguardando";
}
