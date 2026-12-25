// Números do plano Pro, só em totais, sem nomes. Só lê o banco; não altera nada.
//
//   npm run metricas
//
// O que cada número quer dizer (a conta é feita em calcular, a partir de assinatura_eventos):
//
//   Contas               contas que existem hoje. Conta removida sai de todos os números, inclusive dos passados.
//   Querem assinar       contas que tocaram em "Quero assinar". É intenção, não é venda.
//   Testes iniciados     contas que começaram o teste grátis, em qualquer época.
//   Testes em andamento  testes dentro do prazo, de quem ainda não pagou.
//   Teste para pago      dos testes que já acabaram ou já viraram pagamento, quantos têm um pagamento
//                        depois do início do teste.
//   Assinantes ativos    contas com um período pago que ainda não acabou. Só conta como pago o que foi
//                        liberado com "pago <valor>".
//   Receita mensal       soma, entre os assinantes ativos, do último pagamento levado para 30 dias
//                        (R$ 490 por 365 dias = R$ 40,27 por mês). É o ritmo atual, não o dinheiro que entrou.
//   Recebido no mês      soma dos pagamentos registrados no mês do calendário, no horário de Brasília.
//   Cortesias ativas     contas com o Pro liberado sem cobrar e sem período pago valendo.
//   Pro sem valor        liberações antigas, de antes de separar pago de cortesia. Não entram na receita.
//   Cancelamentos        contas que já pagaram e hoje não têm período pago: o prazo venceu sem renovar ou foi
//                        encerrado com "gratis". Se a conta voltar a pagar, deixa de contar aqui.
import { basename } from "node:path";
import { createClient } from "@supabase/supabase-js";

const DIA = 86_400_000;
const FUSO = "America/Sao_Paulo";
const mes = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit" }).format(ms);

// eventos: linhas de assinatura_eventos, em ordem de id. Função pura.
export function calcular({ contas, interesses, eventos }, agora) {
  const porConta = new Map();
  for (const e of eventos) {
    const lista = porConta.get(e.profissional_id) ?? [];
    lista.push({
      tipo: e.tipo,
      valor: Number(e.valor ?? 0),
      em: Date.parse(e.criado_em),
      ate: Date.parse(e.pro_ate),
    });
    porConta.set(e.profissional_id, lista);
  }

  const r = {
    contas,
    interesses,
    testes: 0,
    testesEmAndamento: 0,
    testesConcluidos: 0,
    testesPagos: 0,
    assinantes: 0,
    receitaMensal: 0,
    recebidoNoMes: 0,
    cortesias: 0,
    semValor: 0,
    cancelamentos: 0,
    cancelamentos30: 0,
  };

  for (const lista of porConta.values()) {
    const pagos = [];
    lista.forEach((e, i) => {
      if (e.tipo !== "assinatura" || !(e.valor > 0)) return;
      if (mes(e.em) === mes(agora)) r.recebidoNoMes += e.valor;
      pagos.push({
        indice: i,
        // Renovação antecipada começa quando o período anterior acaba
        dias: (e.ate - Math.max(e.em, lista[i - 1]?.ate ?? 0)) / DIA,
        valor: e.valor,
        // Um encerramento posterior corta o período pago
        fim: Math.min(...lista.slice(i).map((x) => x.ate)),
      });
    });
    const valendo = pagos.filter((p) => p.fim > agora);
    const ultimo = lista.at(-1);

    const teste = lista.findIndex((e) => e.tipo === "teste");
    if (teste >= 0) {
      r.testes++;
      const pagou = pagos.some((p) => p.indice > teste);
      const andando = !pagou && ultimo.tipo === "teste" && ultimo.ate > agora;
      if (andando) r.testesEmAndamento++;
      else r.testesConcluidos++;
      if (pagou) r.testesPagos++;
    }

    if (valendo.length) {
      const p = valendo.at(-1);
      r.assinantes++;
      if (p.dias > 0) r.receitaMensal += (p.valor / p.dias) * 30;
    } else {
      if (pagos.length) {
        r.cancelamentos++;
        if (Math.max(...pagos.map((p) => p.fim)) > agora - 30 * DIA) r.cancelamentos30++;
      }
      if (ultimo.ate > agora && ultimo.tipo === "cortesia") r.cortesias++;
      if (ultimo.ate > agora && ultimo.tipo === "assinatura") r.semValor++;
    }
  }
  r.receitaMensal = Math.round(r.receitaMensal * 100) / 100;
  r.recebidoNoMes = Math.round(r.recebidoNoMes * 100) / 100;
  return r;
}

export function relatorio(r) {
  const reais = (v) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
  const taxa = r.testesConcluidos ? ` (${Math.round((r.testesPagos / r.testesConcluidos) * 100)}%)` : "";
  return [
    ["Contas", r.contas],
    ["Querem assinar", r.interesses],
    ["Testes iniciados", r.testes],
    ["Testes em andamento", r.testesEmAndamento],
    ["Teste para pago", `${r.testesPagos} de ${r.testesConcluidos}${taxa}`],
    ["Assinantes ativos", r.assinantes],
    ["Receita mensal", reais(r.receitaMensal)],
    ["Recebido no mês", reais(r.recebidoNoMes)],
    ["Cortesias ativas", r.cortesias],
    ["Pro sem valor informado", r.semValor],
    ["Cancelamentos", `${r.cancelamentos} (${r.cancelamentos30} nos últimos 30 dias)`],
  ]
    .map(([nome, valor]) => `  ${nome.padEnd(26)} ${valor}`)
    .join("\n");
}

function parar(msg) {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
}

async function principal() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) parar("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.producao.");
  const supabase = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

  async function contar(tabela, coluna) {
    const { count, error } = await supabase.from(tabela).select(coluna, { count: "exact", head: true });
    if (error || count === null) parar(`Não foi possível contar ${tabela}. ${error?.message ?? ""}`);
    return count;
  }

  // O banco devolve no máximo mil linhas por vez; continua a partir do último id
  const eventos = [];
  for (;;) {
    const { data, error } = await supabase
      .from("assinatura_eventos")
      .select("id, profissional_id, tipo, pro_ate, valor, criado_em")
      .gt("id", eventos.at(-1)?.id ?? 0)
      .order("id")
      .limit(1000);
    if (error) parar(`Não foi possível ler o histórico de planos. ${error.message}`);
    if (!data.length) break;
    eventos.push(...data);
  }

  const contas = await contar("profissionais", "id");
  const interesses = await contar("interesses_pro", "profissional_id");
  console.log(`\n${relatorio(calcular({ contas, interesses, eventos }, Date.now()))}\n`);
  console.log("  O que cada número quer dizer está no começo de scripts/metricas.mjs.\n");
}

if (basename(process.argv[1] ?? "") === "metricas.mjs") await principal();
