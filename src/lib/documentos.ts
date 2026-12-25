// Modelos de documentos: os que já vêm prontos e o preenchimento com os dados da sessão.
// Declaração só comprova comparecimento: não leva sintoma, diagnóstico nem estado psicológico
// (Resolução CFP 06/2019). Atestado psicológico é outro documento e não sai daqui.

export type ModeloDoc = { titulo: string; corpo: string };

export const MODELOS_DOC: Record<"recibo" | "declaracao", ModeloDoc> = {
  recibo: {
    titulo: "Recibo de pagamento",
    corpo:
      "Recebi de {{paciente}} a quantia de {{valor}} ({{valor_extenso}}), referente ao atendimento psicológico realizado em {{data_sessao}}.",
  },
  declaracao: {
    titulo: "Declaração de comparecimento",
    corpo:
      "Declaro, para os devidos fins, que {{paciente}} compareceu a atendimento psicológico no dia {{data_sessao}}, das {{hora_inicio}} às {{hora_fim}}.",
  },
};

export type BaseDoc = keyof typeof MODELOS_DOC;
export const ehBaseDoc = (s: string): s is BaseDoc => Object.hasOwn(MODELOS_DOC, s);

// O que dá para usar entre chaves num modelo
export const CAMPOS = {
  paciente: "nome do paciente",
  data_sessao: "data da sessão",
  hora_inicio: "horário de início",
  hora_fim: "horário de fim",
  valor: "valor",
  valor_extenso: "valor por extenso",
  profissional: "seu nome",
  crp: "seu CRP",
  hoje: "data de hoje",
} as const;

export type Valores = Partial<Record<keyof typeof CAMPOS, string | null>>;

// Troca {{campo}} pelo valor. O que falta vira [nome do campo], para preencher à mão antes de emitir.
export function preencher(corpo: string, valores: Valores) {
  return corpo.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (tudo, chave: string) =>
    Object.hasOwn(CAMPOS, chave)
      ? valores[chave as keyof typeof CAMPOS] || `[${CAMPOS[chave as keyof typeof CAMPOS]}]`
      : tudo,
  );
}

// Primeiro espaço que ficou sem preencher, ou null
export function faltando(texto: string) {
  const rotulo = Object.values(CAMPOS).find((r) => texto.includes(`[${r}]`));
  return rotulo ? `[${rotulo}]` : (texto.match(/\{\{[^}]*\}\}/)?.[0] ?? null);
}

// Campo escrito errado num modelo ("{{paciente}}"), ou null
export function campoDesconhecido(corpo: string) {
  for (const [tudo, chave] of corpo.matchAll(/\{\{([^}]*)\}\}/g)) {
    if (!Object.hasOwn(CAMPOS, chave.trim())) return tudo;
  }
  return null;
}

// ---------- Valor por extenso ----------

const ATE_19 =
  "zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove".split(" ");
const DEZENAS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const CENTENAS =
  " cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos".split(" ");

function ate999(n: number): string {
  if (n === 100) return "cem";
  const partes: string[] = [];
  if (n >= 100) partes.push(CENTENAS[Math.floor(n / 100)]);
  const resto = n % 100;
  if (resto >= 20) {
    partes.push(DEZENAS[Math.floor(resto / 10)]);
    if (resto % 10) partes.push(ATE_19[resto % 10]);
  } else if (resto) partes.push(ATE_19[resto]);
  return partes.join(" e ");
}

function inteiroPorExtenso(n: number): string {
  if (n === 0) return "zero";
  const milhoes = Math.floor(n / 1_000_000);
  const milhares = Math.floor(n / 1000) % 1000;
  const resto = n % 1000;
  const grupos: { texto: string; valor: number }[] = [];
  if (milhoes) grupos.push({ texto: `${ate999(milhoes)} ${milhoes === 1 ? "milhão" : "milhões"}`, valor: milhoes });
  if (milhares) grupos.push({ texto: milhares === 1 ? "mil" : `${ate999(milhares)} mil`, valor: milhares });
  if (resto) grupos.push({ texto: ate999(resto), valor: resto });
  // "mil e cem", "mil e vinte", mas "mil duzentos e trinta"
  return grupos
    .map((g, i) => {
      if (i === 0) return g.texto;
      const liga = i === grupos.length - 1 && (g.valor < 100 || g.valor % 100 === 0);
      return `${liga ? " e " : " "}${g.texto}`;
    })
    .join("");
}

export function valorPorExtenso(valor: number) {
  const centavos = Math.round(valor * 100);
  const r = Math.floor(centavos / 100);
  const c = centavos % 100;
  const partes: string[] = [];
  if (r) partes.push(`${inteiroPorExtenso(r)} ${r === 1 ? "real" : r % 1_000_000 === 0 ? "de reais" : "reais"}`);
  if (c) partes.push(`${ate999(c)} ${c === 1 ? "centavo" : "centavos"}`);
  return partes.join(" e ") || "zero reais";
}
