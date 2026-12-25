import assert from "node:assert/strict";
import { test } from "node:test";
import { MODELOS_DOC, campoDesconhecido, faltando, preencher, valorPorExtenso } from "@/lib/documentos";

test("valor por extenso", () => {
  const casos = [
    [0, "zero reais"],
    [0.01, "um centavo"],
    [0.5, "cinquenta centavos"],
    [1, "um real"],
    [1.01, "um real e um centavo"],
    [16, "dezesseis reais"],
    [21, "vinte e um reais"],
    [100, "cem reais"],
    [101, "cento e um reais"],
    [150, "cento e cinquenta reais"],
    [199.99, "cento e noventa e nove reais e noventa e nove centavos"],
    [1000, "mil reais"],
    [1020, "mil e vinte reais"],
    [1100, "mil e cem reais"],
    [1234.56, "mil duzentos e trinta e quatro reais e cinquenta e seis centavos"],
    [2000, "dois mil reais"],
    [21500, "vinte e um mil e quinhentos reais"],
    [1000000, "um milhão de reais"],
    [2000000.5, "dois milhões de reais e cinquenta centavos"],
    [1200000, "um milhão e duzentos mil reais"],
    [1000001, "um milhão e um reais"],
    // O maior valor que cabe no banco
    [99999999.99, "noventa e nove milhões novecentos e noventa e nove mil novecentos e noventa e nove reais e noventa e nove centavos"],
  ];
  for (const [valor, texto] of casos) assert.equal(valorPorExtenso(valor), texto, String(valor));
});

test("valor por extenso não perde centavo por arredondamento", () => {
  assert.equal(valorPorExtenso(1.15), "um real e quinze centavos");
  assert.equal(valorPorExtenso(0.1 + 0.2), "trinta centavos");
  assert.equal(valorPorExtenso(1.999), "dois reais");
});

test("preenche o recibo inteiro", () => {
  const texto = preencher(MODELOS_DOC.recibo.corpo, {
    paciente: "Fulana de Teste",
    valor: "R$ 150,00",
    valor_extenso: valorPorExtenso(150),
    data_sessao: "24 de dezembro de 2026",
  });
  assert.equal(
    texto,
    "Recebi de Fulana de Teste a quantia de R$ 150,00 (cento e cinquenta reais), referente ao atendimento psicológico realizado em 24 de dezembro de 2026.",
  );
  assert.equal(faltando(texto), null);
});

test("o que falta vira espaço marcado", () => {
  const texto = preencher("Eu, {{ profissional }}, CRP {{crp}}.", { profissional: "Fulana", crp: null });
  assert.equal(texto, "Eu, Fulana, CRP [seu CRP].");
  assert.equal(faltando(texto), "[seu CRP]");
});

test("valor com cifrão ou chaves entra como texto, sem ser reinterpretado", () => {
  assert.equal(preencher("{{paciente}}", { paciente: "$& $1 {{crp}}" }), "$& $1 {{crp}}");
});

test("campo escrito errado continua à vista e é apontado", () => {
  assert.equal(preencher("{{pasiente}}", {}), "{{pasiente}}");
  assert.equal(faltando("{{pasiente}}"), "{{pasiente}}");
  assert.equal(campoDesconhecido("{{paciente}} {{ hoje }} {{pasiente}}"), "{{pasiente}}");
  assert.equal(campoDesconhecido("{{toString}}"), "{{toString}}");
  assert.equal(campoDesconhecido(MODELOS_DOC.recibo.corpo + MODELOS_DOC.declaracao.corpo), null);
});
