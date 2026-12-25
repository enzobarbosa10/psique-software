// Arquivo .ics para o paciente salvar o horário no calendário do aparelho. O título é neutro e o
// link da sessão fica de fora: o calendário costuma ser visto por outras pessoas.
import { createHash } from "node:crypto";
import { carregarSessao } from "../carregar";

const utc = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
const escapar = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " ").trim();

// O formato pede linhas de até 75 bytes; o que passa continua na linha de baixo, depois de um espaço
function dobrar(linha: string) {
  const partes = [""];
  for (const c of linha) {
    if (Buffer.byteLength(partes[partes.length - 1] + c) > 74) partes.push("");
    partes[partes.length - 1] += c;
  }
  return partes.join("\r\n ");
}

export async function GET(_: Request, { params }: RouteContext<"/sessao/[token]/calendario">) {
  const { token } = await params;
  const s = await carregarSessao(token);
  if (s?.estado !== "marcada") return new Response("Esta sessão não está mais marcada.", { status: 404 });

  const agora = new Date();
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Agenda//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    // Mesmo identificador depois de remarcar: salvar de novo atualiza o evento em vez de criar outro
    `UID:${createHash("sha256").update(token).digest("hex").slice(0, 32)}`,
    `SEQUENCE:${Math.floor(agora.getTime() / 1000)}`,
    `DTSTAMP:${utc(agora)}`,
    `DTSTART:${utc(new Date(s.inicio))}`,
    `DTEND:${utc(new Date(s.fim))}`,
    `SUMMARY:${s.profissional ? `Horário com ${escapar(s.profissional)}` : "Horário marcado"}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  return new Response(ics.map(dobrar).join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="horario.ics"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      "Referrer-Policy": "no-referrer",
    },
  });
}
