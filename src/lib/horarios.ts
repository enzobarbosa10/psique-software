// Horários livres a partir dos horários de atendimento. A mesma conta é refeita no banco
// (função agendar_publico), então os dois lados precisam gerar os mesmos horários.
import { diaDaSemana, hhmm, instante, minutos } from "@/lib/datas";

export type Janela = { dia: number; inicio: string; fim: string };
export type Intervalo = { inicio: string; fim: string };

export function horariosDoDia(data: string, janelas: Janela[], duracao: number, intervalo: number, fuso: string) {
  const dia = diaDaSemana(data);
  const lista: Date[] = [];
  for (const j of janelas) {
    if (j.dia !== dia) continue;
    const fim = minutos(j.fim);
    for (let t = minutos(j.inicio); t + duracao <= fim; t += duracao + intervalo) {
      lista.push(instante(data, hhmm(t), fuso));
    }
  }
  return lista.sort((a, b) => a.getTime() - b.getTime());
}

export function conflita(inicio: Date, duracao: number, ocupados: Intervalo[]) {
  const a = inicio.getTime();
  const b = a + duracao * 60_000;
  return ocupados.some((o) => new Date(o.inicio).getTime() < b && new Date(o.fim).getTime() > a);
}
