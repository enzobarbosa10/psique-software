// Formatos de dinheiro, telefone e rótulos usados no sistema.

export function reais(valor: number | null | undefined) {
  if (valor == null) return "";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

// "150", "150,00", "1.200", "1.200,50", "R$ 90" -> número (null se vazio, NaN se inválido)
export function lerValor(texto: FormDataEntryValue | null): number | null {
  const s = String(texto ?? "")
    .replace(/R\$|\s/g, "")
    .trim();
  if (!s) return null;
  // Ponto a cada três números separa milhar; sozinho antes de um ou dois, separa centavos
  const normal = /^[1-9]\d{0,2}(\.\d{3})+(,|$)/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normal)) return Number.NaN;
  return Number(normal);
}

// Valor para pôr de volta num campo: 150 -> "150,00"
export function valorCampo(valor: number | null | undefined) {
  if (valor == null) return "";
  return valor.toFixed(2).replace(".", ",");
}

export function soDigitos(s: string | null | undefined) {
  return (s ?? "").replace(/\D/g, "");
}

// Telefone brasileiro só com números ganha forma de telefone, para a planilha não tratar como conta:
// "+5511988887777" -> "+55 (11) 98888-7777". O que não for reconhecido volta como foi digitado.
export function telefoneLegivel(telefone: string | null | undefined) {
  const s = (telefone ?? "").trim();
  const [, pais, ddd, meio, fim] = /^(55)?(\d{2})(\d{4,5})(\d{4})$/.exec(soDigitos(s)) ?? [];
  if (!ddd || /[^\d\s()+.-]/.test(s) || (s.startsWith("+") && !pais)) return s;
  return `${pais ? "+55 " : ""}(${ddd}) ${meio}-${fim}`;
}

// Link de WhatsApp para um telefone brasileiro (acrescenta o 55 se faltar; com "+", o código do país já veio)
export function linkWhatsApp(telefone: string | null | undefined, texto?: string) {
  // Sem o zero da operadora ("011 98888-7777")
  const d = soDigitos(telefone).replace(/^0+/, "");
  if (d.length < 10) return null;
  const numero = d.length <= 11 && !telefone?.trim().startsWith("+") ? `55${d}` : d;
  return `https://wa.me/${numero}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
}

export const STATUS_SESSAO: Record<string, string> = {
  agendada: "Agendada",
  realizada: "Realizada",
  faltou: "Faltou",
  cancelada: "Cancelada",
};

export const MODALIDADE: Record<string, string> = {
  presencial: "Presencial",
  online: "Online",
};

export const FORMAS: Record<string, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  cartao: "Cartão",
  transferencia: "Transferência",
  outro: "Outro",
};

export const TIPOS_FEEDBACK: Record<string, string> = {
  problema: "Problema",
  ideia: "Ideia",
  duvida: "Dúvida",
  elogio: "Elogio",
};

// Primeira letra maiúscula ("quarta-feira" -> "Quarta-feira")
export function maiuscula(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function texto(fd: FormData, campo: string, max = 500) {
  return String(fd.get(campo) ?? "")
    .trim()
    .slice(0, max);
}
