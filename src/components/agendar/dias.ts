// Dias e horários livres que o paciente vê, a partir do que o banco devolve em agenda_publica.
import { agoraMs, diaCurto, diaLongo, diaSemanaAbrev, hoje, minutos, noFuso, somarDias } from "@/lib/datas";
import { conflita, horariosDoDia, type Intervalo, type Janela } from "@/lib/horarios";

export type Agenda = {
  nome: string;
  crp: string | null;
  apresentacao: string | null;
  fuso: string;
  duracao_min: number;
  intervalo_min: number;
  antecedencia_horas: number;
  janela_dias: number;
  modalidades: string;
  disponibilidade: Janela[];
  ocupados: Intervalo[];
};

export type DiaLivre = {
  data: string;
  abrev: string;
  numero: string;
  mes: string;
  titulo: string;
  horarios: { iso: string; hora: string }[];
};

// Ao remarcar, a sessão mantém a duração dela (que pode não ser a padrão) e o horário atual não aparece
export function diasLivres(agenda: Agenda, sessao?: { inicio: string; duracao: number }): DiaLivre[] {
  const { fuso } = agenda;
  const duracao = sessao?.duracao ?? agenda.duracao_min;
  const atual = sessao && new Date(sessao.inicio).getTime();
  const limite = agoraMs() + agenda.antecedencia_horas * 3_600_000;
  const primeiro = hoje(fuso);
  const dias: DiaLivre[] = [];

  for (let i = 0; i <= agenda.janela_dias; i++) {
    const data = somarDias(primeiro, i);
    const horarios = horariosDoDia(data, agenda.disponibilidade, agenda.duracao_min, agenda.intervalo_min, fuso)
      .filter((h) => h.getTime() >= limite && h.getTime() !== atual && !conflita(h, duracao, agenda.ocupados))
      .map((h) => ({ iso: h.toISOString(), ...noFuso(h, fuso) }))
      .filter(({ hora, dia }) => {
        const m = minutos(hora);
        return agenda.disponibilidade.some((j) => j.dia === dia && minutos(j.inicio) <= m && m + duracao <= minutos(j.fim));
      })
      .map(({ iso, hora }) => ({ iso, hora }));
    if (!horarios.length) continue;
    dias.push({
      data,
      abrev: diaSemanaAbrev(data),
      numero: String(Number(data.slice(8))),
      mes: diaCurto(data).split(" ").pop()?.replace(".", "") ?? "",
      titulo: diaLongo(data),
      horarios,
    });
  }
  return dias;
}

export function nomeFuso(fuso: string) {
  return fuso === "America/Sao_Paulo" ? "Brasília" : (fuso.split("/")[1] ?? fuso).replaceAll("_", " ");
}
