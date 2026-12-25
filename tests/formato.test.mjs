import assert from "node:assert/strict";
import { test } from "node:test";
import { lerValor, linkWhatsApp, maiuscula, reais, telefoneLegivel, valorCampo } from "@/lib/formato";

test("lerValor entende os jeitos comuns de escrever", () => {
  const casos = {
    150: 150, "150,00": 150, "150.00": 150, "150,5": 150.5, "1.200,50": 1200.5, "R$ 90": 90, " R$ 1.200,00 ": 1200,
    "1200": 1200, "1.200": 1200, "1.200.000": 1200000, 0: 0, "0,50": 0.5,
  };
  for (const [entra, sai] of Object.entries(casos)) assert.equal(lerValor(entra), sai, entra);
});

test("lerValor separa vazio de inválido", () => {
  assert.equal(lerValor(""), null);
  assert.equal(lerValor("  "), null);
  assert.equal(lerValor(null), null);
  for (const s of ["abc", "-10", "1,234", "1,2,3", "12.34,50", "1.2.3", "0.500", "10 reais", "1e5", "150,"]) {
    assert.ok(Number.isNaN(lerValor(s)), s);
  }
});

test("valor vai para o campo e volta igual", () => {
  for (const v of [0, 0.5, 150, 1234.56, 99999999.99]) assert.equal(lerValor(valorCampo(v)), v);
  assert.equal(valorCampo(null), "");
});

test("reais no formato brasileiro", () => {
  assert.equal(reais(1200.5).replace(/\s/g, " "), "R$ 1.200,50");
  assert.equal(reais(0).replace(/\s/g, " "), "R$ 0,00");
  assert.equal(reais(null), "");
});

test("link do WhatsApp", () => {
  assert.equal(linkWhatsApp("(11) 98888-7777"), "https://wa.me/5511988887777");
  assert.equal(linkWhatsApp("+55 11 98888-7777"), "https://wa.me/5511988887777");
  assert.equal(linkWhatsApp("55 99888-7777"), "https://wa.me/5555998887777");
  assert.equal(linkWhatsApp("+1 415 555 2671"), "https://wa.me/14155552671");
  assert.equal(linkWhatsApp("011 98888-7777"), "https://wa.me/5511988887777");
  assert.equal(linkWhatsApp("98888-7777"), null);
  assert.equal(linkWhatsApp(null), null);
  assert.equal(linkWhatsApp("11988887777", "Olá & até"), "https://wa.me/5511988887777?text=Ol%C3%A1%20%26%20at%C3%A9");
});

test("telefoneLegivel formata o brasileiro e não mexe no resto", () => {
  assert.equal(telefoneLegivel("+5511988887777"), "+55 (11) 98888-7777");
  assert.equal(telefoneLegivel("1133334444"), "(11) 3333-4444");
  assert.equal(telefoneLegivel("55998887777"), "(55) 99888-7777");
  assert.equal(telefoneLegivel("+14155552671"), "+14155552671");
  assert.equal(telefoneLegivel("11 3333-4444 ramal 5"), "11 3333-4444 ramal 5");
  assert.equal(telefoneLegivel(null), "");
});

test("maiuscula", () => {
  assert.equal(maiuscula("quarta-feira"), "Quarta-feira");
  assert.equal(maiuscula(""), "");
});
