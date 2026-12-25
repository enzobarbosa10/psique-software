// CSV para abrir direto no Excel em português: separador ";", BOM e linhas com CRLF.

// Número ("-150,00") ou telefone com código do país ("+55 (11) 98888-7777") não viram fórmula perigosa
const NUMERO_OU_TELEFONE = /^[+-]?\d+([.,]\d+)?$|^\+\d[\d ().-]*$/;

export function celula(valor: string | null | undefined) {
  let s = valor ?? "";
  // Um nome como "=HYPERLINK(...)" seria executado pela planilha. O apóstrofo faz virar texto.
  if (/^\s*[=+\-@]|^[\t\r\n]/.test(s) && !NUMERO_OU_TELEFONE.test(s)) s = `'${s}`;
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csv(cabecalho: string[], linhas: (string | null | undefined)[][]) {
  return `\uFEFF${[cabecalho, ...linhas].map((l) => l.map(celula).join(";")).join("\r\n")}\r\n`;
}
