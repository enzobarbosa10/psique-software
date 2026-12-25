import assert from "node:assert/strict";
import { test } from "node:test";
import { noFuso } from "@/lib/datas";
import { conflita, horariosDoDia } from "@/lib/horarios";

const SP = "America/Sao_Paulo";
const QUINTA = "2026-12-24";
const horas = (lista) => lista.map((d) => noFuso(d, SP).hora);

test("gera os horários que cabem inteiros na janela, com o intervalo", () => {
  const janela = [{ dia: 4, inicio: "08:00:00", fim: "11:00:00" }];
  assert.deepEqual(horas(horariosDoDia(QUINTA, janela, 50, 10, SP)), ["08:00", "09:00", "10:00"]);
  assert.deepEqual(horas(horariosDoDia(QUINTA, janela, 60, 0, SP)), ["08:00", "09:00", "10:00"]);
  assert.deepEqual(horas(horariosDoDia(QUINTA, janela, 60, 15, SP)), ["08:00", "09:15"]);
});

test("a última sessão pode terminar bem no fim da janela", () => {
  assert.deepEqual(horas(horariosDoDia(QUINTA, [{ dia: 4, inicio: "08:00", fim: "08:50" }], 50, 10, SP)), ["08:00"]);
  assert.deepEqual(horas(horariosDoDia(QUINTA, [{ dia: 4, inicio: "08:00", fim: "08:49" }], 50, 10, SP)), []);
});

test("usa só as janelas do dia da semana e devolve em ordem", () => {
  const janelas = [
    { dia: 4, inicio: "14:00", fim: "15:00" },
    { dia: 4, inicio: "08:00", fim: "09:00" },
    { dia: 5, inicio: "10:00", fim: "11:00" },
  ];
  assert.deepEqual(horas(horariosDoDia(QUINTA, janelas, 60, 0, SP)), ["08:00", "14:00"]);
  assert.deepEqual(horariosDoDia("2026-12-27", janelas, 60, 0, SP), []);
});

test("horário à noite continua no mesmo dia local", () => {
  const [d] = horariosDoDia(QUINTA, [{ dia: 4, inicio: "22:00", fim: "23:00" }], 60, 0, SP);
  assert.equal(d.toISOString(), "2026-12-25T01:00:00.000Z");
});

test("conflita quando sobrepõe, não quando encosta", () => {
  const ocupado = [{ inicio: "2026-12-24T14:00:00Z", fim: "2026-12-24T15:00:00Z" }];
  const bate = (hora, duracao) => conflita(new Date(`2026-12-24T${hora}:00Z`), duracao, ocupado);
  assert.equal(bate("13:00", 60), false);
  assert.equal(bate("15:00", 60), false);
  assert.equal(bate("13:00", 61), true);
  assert.equal(bate("14:59", 50), true);
  assert.equal(bate("14:15", 15), true);
  assert.equal(bate("13:00", 180), true);
  assert.equal(conflita(new Date("2026-12-24T14:00:00Z"), 50, []), false);
});

test("conflita entende o fuso escrito no texto do banco", () => {
  assert.equal(conflita(new Date("2026-12-24T17:00:00Z"), 50, [{ inicio: "2026-12-24T14:00:00-03:00", fim: "2026-12-24T14:50:00-03:00" }]), true);
});
