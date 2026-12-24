// Formatos de dinheiro, telefone e rótulos usados no sistema.

export function reais(valor: number | null | undefined) {
  if (valor == null) return "";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

// "150", "150,00", "1.200,50", "R$ 90" -> número (null se vazio, NaN se inválido)
export function lerValor(texto: FormDataEntryValue | null): number | null {
  const s = String(texto ?? "")
    .replace(/R\$|\s/g, "")
    .trim();
  if (!s) return null;
  const normal = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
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

// Link de WhatsApp para um telefone brasileiro (acrescenta o 55 se faltar)
export function linkWhatsApp(telefone: string | null | undefined, texto?: string) {
  const d = soDigitos(telefone);
  if (d.length < 10) return null;
  const numero = d.length <= 11 ? `55${d}` : d;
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
