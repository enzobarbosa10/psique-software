import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dataExtensa, dataNumerica, dataValida, diaDaSemana, hhmm, horaValida, inicioDaSemana, instante, intervaloSemana, minutos, noFuso, somarDias,
} from "@/lib/datas";

const SP = "America/Sao_Paulo";

test("dataValida recusa dia que não existe", () => {
  for (const s of ["2026-02-30", "2026-02-29", "2026-04-31", "2100-02-29", "2026-13-01", "2026-00-10", "2026-01-00", "2026-01-32"]) {
    assert.equal(dataValida(s), false, s);
  }
});

test("dataValida aceita datas reais, inclusive 29/2 em ano bissexto", () => {
  for (const s of ["2026-12-24", "2028-02-29", "2000-02-29", "2026-01-31"]) assert.equal(dataValida(s), true, s);
});

test("dataValida recusa outro formato e outro tipo", () => {
  for (const s of ["", "24/12/2026", "2026-1-1", "2026-12-24T10:00", " 2026-12-24", null, undefined, 20261224, ["2026-12-24"]]) {
    assert.equal(dataValida(s), false);
  }
});

test("horaValida vai de 00:00 a 23:59", () => {
  for (const s of ["00:00", "09:05", "23:59"]) assert.equal(horaValida(s), true, s);
  for (const s of ["24:00", "9:00", "12:60", "", null]) assert.equal(horaValida(s), false);
});

test("instante converte a hora local de cada fuso", () => {
  assert.equal(instante("2026-12-24", "14:00", SP).toISOString(), "2026-12-24T17:00:00.000Z");
  assert.equal(instante("2026-12-24", "14:00", "America/Manaus").toISOString(), "2026-12-24T18:00:00.000Z");
  assert.equal(instante("2026-12-24", "14:00", "America/Rio_Branco").toISOString(), "2026-12-24T19:00:00.000Z");
  assert.equal(instante("2026-12-24", "14:00", "America/Noronha").toISOString(), "2026-12-24T16:00:00.000Z");
});

test("sessão à noite cai no dia seguinte em UTC, mas não muda de dia no fuso", () => {
  const d = instante("2026-12-31", "22:30", SP);
  assert.equal(d.toISOString(), "2027-01-01T01:30:00.000Z");
  assert.deepEqual(noFuso(d, SP), { data: "2026-12-31", hora: "22:30", dia: 4 });
});

test("meia-noite é 00:00, não 24:00", () => {
  assert.deepEqual(noFuso("2026-12-25T03:00:00Z", SP), { data: "2026-12-25", hora: "00:00", dia: 5 });
  assert.equal(noFuso("2026-12-25T02:59:59Z", SP).data, "2026-12-24");
});

test("ida e volta em todas as horas, com e sem horário de verão antigo", () => {
  for (const data of ["2026-07-10", "2018-12-10", "2028-02-29"]) {
    for (let h = 0; h < 24; h++) {
      const hora = hhmm(h * 60 + 30);
      const volta = noFuso(instante(data, hora, SP), SP);
      assert.deepEqual([volta.data, volta.hora], [data, hora]);
    }
  }
  assert.equal(instante("2018-12-10", "12:00", SP).toISOString(), "2018-12-10T14:00:00.000Z");
});

test("somarDias atravessa mês, ano e 29 de fevereiro", () => {
  assert.equal(somarDias("2026-12-31", 1), "2027-01-01");
  assert.equal(somarDias("2028-02-28", 1), "2028-02-29");
  assert.equal(somarDias("2026-02-28", 1), "2026-03-01");
  assert.equal(somarDias("2028-03-01", -1), "2028-02-29");
});

test("a semana começa na segunda", () => {
  assert.equal(diaDaSemana("2026-12-27"), 0);
  assert.equal(inicioDaSemana("2026-12-27"), "2026-12-21");
  assert.equal(inicioDaSemana("2026-12-21"), "2026-12-21");
  assert.equal(inicioDaSemana("2027-01-01"), "2026-12-28");
});

test("minutos e hhmm são inversos", () => {
  assert.equal(minutos("08:05"), 485);
  assert.equal(minutos("08:05:00"), 485);
  assert.equal(hhmm(485), "08:05");
});

test("datas por escrito não escorregam de dia", () => {
  assert.equal(dataNumerica("2026-01-01"), "01/01/2026");
  assert.equal(dataExtensa("2028-02-29"), "29 de fevereiro de 2028");
  assert.match(intervaloSemana("2026-12-21"), /^21 a 27 de dez/);
  assert.match(intervaloSemana("2026-12-28"), /^28 de dez\.? a 3 de jan/);
});
