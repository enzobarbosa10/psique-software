import assert from "node:assert/strict";
import { test } from "node:test";
import { celula, csv } from "@/lib/csv";
import { FalhaLeitura, TABELAS, ehArquivo, gerarArquivo, lerTudo } from "@/lib/exportacao";

test("csv tem BOM, ponto e vírgula e CRLF", () => {
  assert.equal(csv(["Nome", "Valor"], [["Ana", "150,00"], [null, undefined]]), "\uFEFFNome;Valor\r\nAna;150,00\r\n;\r\n");
});

test("célula com separador, aspas ou quebra de linha vai entre aspas", () => {
  assert.equal(celula("a;b"), '"a;b"');
  assert.equal(celula('disse "oi"'), '"disse ""oi"""');
  assert.equal(celula("linha 1\nlinha 2"), '"linha 1\nlinha 2"');
  assert.equal(celula("a, b"), "a, b");
});

test("fórmula vira texto", () => {
  for (const s of ["=1+1", "+cmd|x", "-2+3", "@SUM(A1)", "\t=1", "- quebrar", "  =1+1", "+55 11+A1"]) {
    assert.ok(celula(s).startsWith("'"), s);
  }
  assert.equal(celula('=HYPERLINK("http://x";"y")'), '"\'=HYPERLINK(""http://x"";""y"")"');
  assert.equal(celula("\r=1"), '"\'\r=1"');
});

test("telefone e número passam sem apóstrofo", () => {
  for (const s of ["+55 (11) 98888-7777", "+55 11 98888-7777", "(11) 98888-7777", "-150,00", "150,00", "+10", "-1.5"]) {
    assert.equal(celula(s), s);
  }
});

// ---------- Banco de mentira: mesma cadeia de chamadas do Supabase, com teto por página ----------

function falso(tabelas, { teto = 1000, falhaEm } = {}) {
  const pedidos = [];
  return {
    pedidos,
    from(tabela) {
      let linhas = [...(tabelas[tabela] ?? [])];
      let chave;
      let limite = Infinity;
      const q = {
        select: (_, opcoes) => (assert.equal(opcoes.count, "exact"), q),
        match: (f) => ((linhas = linhas.filter((l) => Object.entries(f).every(([c, v]) => l[c] === v))), q),
        order: (c) => ((chave = c), q),
        limit: (n) => ((limite = n), q),
        gt: (c, v) => ((linhas = linhas.filter((l) => l[c] > v)), q),
        then(resolve) {
          pedidos.push(tabela);
          const vez = pedidos.filter((t) => t === tabela).length;
          if (falhaEm?.tabela === tabela && vez === falhaEm.vez) return resolve({ data: null, count: null, error: { code: "57014" } });
          linhas.sort((a, b) => (a[chave] < b[chave] ? -1 : 1));
          resolve({ data: linhas.slice(0, Math.min(limite, teto)), count: linhas.length, error: null });
        },
      };
      return q;
    },
  };
}

const EU = "eu";
const perfil = { id: EU, nome: "Fulana", fuso: "America/Sao_Paulo", novidades_vistas_em: "2026-01-01T00:00:00Z" };
const paciente = (n, extra) => ({
  id: String(n).padStart(6, "0"), profissional_id: EU, nome: `Paciente ${n}`, telefone: null, email: null, nascimento: null,
  contato_emergencia: null, valor_sessao: null, observacoes: null, ativo: true, origem: "manual", criado_em: "2026-12-25T01:00:00Z", ...extra,
});
const muitos = (n) => Array.from({ length: n }, (_, i) => paciente(i));

test("lê todas as páginas, sem repetir nem pular", async () => {
  for (const n of [0, 1, 999, 1000, 1001, 2500]) {
    const linhas = await lerTudo(falso({ pacientes: muitos(n) }), "pacientes", { profissional_id: EU });
    assert.equal(new Set(linhas.map((l) => l.id)).size, n);
    assert.equal(linhas.length, n);
  }
});

test("lê tudo mesmo se o servidor devolver páginas menores do que o pedido", async () => {
  assert.equal((await lerTudo(falso({ pacientes: muitos(1234) }, { teto: 100 }), "pacientes", { profissional_id: EU })).length, 1234);
});

test("erro na segunda página derruba a leitura inteira", async () => {
  const db = falso({ pacientes: muitos(1500) }, { falhaEm: { tabela: "pacientes", vez: 2 } });
  await assert.rejects(lerTudo(db, "pacientes", { profissional_id: EU }), (e) => e instanceof FalhaLeitura && e.codigo === "57014");
});

test("planilha de pacientes: arquivados entram, contas alheias não", async () => {
  const db = falso({
    profissionais: [perfil],
    pacientes: [
      paciente(1, { nome: "Zélia", ativo: false }),
      paciente(2, { nome: "Álvaro", telefone: "+5511988887777", nascimento: "2000-02-29", valor_sessao: 150 }),
      paciente(3, { nome: "Alheia", profissional_id: "outra" }),
    ],
  });
  const { nome, conteudo } = await gerarArquivo(db, EU, "pacientes");
  assert.match(nome, /^soleira-pacientes-\d{4}-\d{2}-\d{2}\.csv$/);
  const linhas = conteudo.trimEnd().split("\r\n");
  assert.equal(linhas.length, 3);
  assert.equal(linhas[1], "Álvaro;+55 (11) 98888-7777;;29/02/2000;;150,00;;Ativo;Cadastro manual;24/12/2026 22:00");
  assert.match(linhas[2], /^Zélia;.*;Arquivado;/);
});

test("planilhas de sessões e pagamentos no fuso dela e em ordem", async () => {
  const s = { profissional_id: EU, status: "realizada", modalidade: "online", valor: 90, origem: "link", pacientes: { nome: "=Fulano" } };
  const db = falso({
    profissionais: [perfil],
    sessoes: [
      { ...s, id: "1", inicio: "2027-01-01T01:00:00Z", fim: "2027-01-01T01:50:00Z" },
      { ...s, id: "2", inicio: "2026-12-24T17:00:00Z", fim: "2026-12-24T17:50:00Z", cancelada_pelo_paciente_em: "2026-12-23T12:00:00Z" },
    ],
    pagamentos: [
      { id: "1", profissional_id: EU, vencimento: "2026-12-24", criado_em: "2026-12-24T17:00:00Z", valor: 90.5, status: "pago",
        pago_em: "2026-12-24", forma: "cartao", descricao: null, pacientes: { nome: "Fulano" }, sessoes: { inicio: "2026-12-24T17:00:00Z" } },
    ],
  });
  const sessoes = (await gerarArquivo(db, EU, "sessoes")).conteudo.split("\r\n");
  assert.equal(sessoes[1], "24/12/2026;14:00;14:50;'=Fulano;Realizada;Online;90,00;Link de agendamento;23/12/2026 09:00;");
  assert.match(sessoes[2], /^31\/12\/2026;22:00;22:50;/);
  const pagamentos = (await gerarArquivo(db, EU, "pagamentos")).conteudo.split("\r\n");
  assert.equal(pagamentos[1], "24/12/2026;Fulano;;90,50;Pago;24/12/2026;Cartão;24/12/2026 14:00");
});

test("cópia completa traz todas as tabelas, sem token nem coluna interna", async () => {
  const tabelas = { profissionais: [perfil] };
  for (const [t, chave] of Object.entries(TABELAS)) {
    tabelas[t] = [{ [chave]: "1", profissional_id: EU, link_token: "segredo", token: "segredo", conteudo: `texto de ${t}` }];
  }
  const { nome, conteudo } = await gerarArquivo(falso(tabelas), EU, "completo");
  assert.match(nome, /^soleira-copia-completa-\d{4}-\d{2}-\d{2}\.json$/);
  const dados = JSON.parse(conteudo);
  for (const t of Object.keys(TABELAS)) assert.equal(dados[t][0].conteudo, `texto de ${t}`);
  assert.equal(dados.perfil.nome, "Fulana");
  assert.doesNotMatch(conteudo, /segredo|token|profissional_id|novidades_vistas_em/);
});

test("falha em qualquer tabela impede a cópia completa", async () => {
  for (const tabela of ["profissionais", ...Object.keys(TABELAS)]) {
    await assert.rejects(gerarArquivo(falso({ profissionais: [perfil] }, { falhaEm: { tabela, vez: 1 } }), EU, "completo"), FalhaLeitura, tabela);
  }
});

test("só os quatro arquivos existem", () => {
  assert.ok(ehArquivo("completo"));
  for (const s of ["", "constructor", "pacientes.csv", "feedbacks"]) assert.equal(ehArquivo(s), false);
});
