// Datas e horários sempre no fuso da profissional. Datas sem hora são texto "AAAA-MM-DD".

export const FUSO_PADRAO = "America/Sao_Paulo";

export const FUSOS = [
  { valor: "America/Sao_Paulo", rotulo: "Brasília (SP, RJ, MG, Sul, Nordeste, GO, DF)" },
  { valor: "America/Manaus", rotulo: "Amazonas, Rondônia, Roraima, MT, MS" },
  { valor: "America/Rio_Branco", rotulo: "Acre" },
  { valor: "America/Noronha", rotulo: "Fernando de Noronha" },
];

const SEMANA = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function pedacos(d: Date, fuso: string) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: fuso,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
  });
  return Object.fromEntries(f.formatToParts(d).map((p) => [p.type, p.value])) as Record<string, string>;
}

// Um instante visto no fuso: data, hora e dia da semana (0 = domingo)
export function noFuso(d: Date | string, fuso: string) {
  const p = pedacos(typeof d === "string" ? new Date(d) : d, fuso);
  return { data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}`, dia: SEMANA.indexOf(p.weekday) };
}

function diferenca(ms: number, fuso: string) {
  const p = pedacos(new Date(ms), fuso);
  const local = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return local - Math.floor(ms / 1000) * 1000;
}

// "2026-12-24" + "14:00" no fuso -> instante (Date)
export function instante(data: string, hora: string, fuso: string) {
  const [y, m, d] = data.split("-").map(Number);
  const [h, mi] = hora.split(":").map(Number);
  const chute = Date.UTC(y, m - 1, d, h, mi);
  let ms = chute - diferenca(chute, fuso);
  ms = chute - diferenca(ms, fuso);
  return new Date(ms);
}

export function hoje(fuso: string) {
  return noFuso(new Date(), fuso).data;
}

export function somarDias(data: string, n: number) {
  const d = new Date(`${data}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diaDaSemana(data: string) {
  return new Date(`${data}T00:00:00Z`).getUTCDay();
}

// Segunda-feira da semana da data
export function inicioDaSemana(data: string) {
  return somarDias(data, -((diaDaSemana(data) + 6) % 7));
}

export function dataValida(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  // O JavaScript lê 2026-02-30 como 2 de março: só vale se a data voltar igual
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function horaValida(s: unknown): s is string {
  return typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export function minutos(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

export function hhmm(min: number) {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

// ---------- Textos ----------

function fmtData(data: string, opcoes: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", ...opcoes }).format(new Date(`${data}T12:00:00Z`));
}

// "qua., 24 de dez."
export function diaCurto(data: string) {
  return fmtData(data, { weekday: "short", day: "numeric", month: "short" });
}

// "quarta-feira, 24 de dezembro"
export function diaLongo(data: string) {
  return fmtData(data, { weekday: "long", day: "numeric", month: "long" });
}

// "24/12/2026"
export function dataNumerica(data: string) {
  return fmtData(data, { day: "2-digit", month: "2-digit", year: "numeric" });
}

// "qua" e "24", para a faixa de dias da agenda
export function diaSemanaAbrev(data: string) {
  return fmtData(data, { weekday: "short" }).replace(".", "");
}

// "24 de dezembro de 2026", para documentos
export function dataExtensa(data: string) {
  return fmtData(data, { day: "numeric", month: "long", year: "numeric" });
}

export function mesAno(data: string) {
  return fmtData(data, { month: "long", year: "numeric" });
}

// "22 a 28 de dez." (ou "29 de dez. a 4 de jan.")
export function intervaloSemana(inicio: string) {
  const fim = somarDias(inicio, 6);
  const mesmoMes = inicio.slice(5, 7) === fim.slice(5, 7);
  const a = fmtData(inicio, mesmoMes ? { day: "numeric" } : { day: "numeric", month: "short" });
  return `${a} a ${fmtData(fim, { day: "numeric", month: "short" })}`;
}

// Relógio do servidor, lido uma vez por pedido (as páginas do sistema nunca ficam em cache)
export function agoraMs() {
  return Date.now();
}
