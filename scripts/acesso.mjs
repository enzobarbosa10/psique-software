// Cria e gerencia os acessos (usuário e senha) ao sistema. Roda no seu computador,
// com a chave secreta do .env.producao; nada disso vai para o site.
//
//   npm run acesso -- criar <usuario> <senha> "<Nome da psicóloga>"   (já nasce no Pro, de cortesia, por 10 anos)
//   npm run acesso -- senha <usuario> <nova-senha>
//   npm run acesso -- listar
//   npm run acesso -- remover <usuario>      (apaga a conta e todos os dados dela; mostra o que será
//                                             apagado e pede para digitar o usuário de novo)
//   npm run acesso -- pro <usuario> [dias]              (Pro de cortesia; sem dizer, 30 dias)
//   npm run acesso -- pro <usuario> [dias] pago <valor> (Pro pago; valor = total recebido pelos dias)
//   npm run acesso -- gratis <usuario>       (volta para o plano Grátis, sem apagar nada)
//
// Os dias do Pro somam ao que ainda falta: quem tem 5 dias e recebe 30 fica com 35.
// Cortesia não entra na receita de "npm run metricas"; pago entra, com o valor informado.
//
// Para usar o banco de teste, troque "acesso" por "acesso:teste" (lê o .env.local).
//
// O usuário é o que a pessoa digita em /login: letras minúsculas, números, ponto, hífen ou sublinhado.
import { basename } from "node:path";
import { createInterface } from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";

// Mesmo formato de src/lib/usuario.ts
const DOMINIO = "usuarios.soleira.invalid";
const VALIDO = /^[a-z0-9](?:[a-z0-9._-]{1,28})[a-z0-9]$/;

const DIA = 86_400_000;

// Toda conta criada aqui já vem com o Pro. O banco exige uma data de fim, então são 10 anos.
const DIAS_CONTA_NOVA = 3650;

// O que "remover" apaga junto com a conta, na ordem em que aparece no aviso
const APAGADOS = [
  ["pacientes", "pacientes"],
  ["registros", "registros de prontuário"],
  ["sessoes", "sessões"],
  ["pagamentos", "pagamentos"],
  ["documentos", "documentos emitidos"],
  ["formularios", "formulários enviados"],
];

// ---------- Funções puras (dá para testar sem banco) ----------

// Soma ao que ainda falta; se o Pro já acabou (ou nunca existiu), conta de agora
export function somarPro(proAte, dias, agora) {
  const atual = proAte ? Date.parse(proAte) : 0;
  return new Date(Math.max(atual, agora) + dias * DIA);
}

// O que vem depois do usuário: [dias] [cortesia | pago <valor>]. Devolve { erro } ou { dias, origem, valor }
export function lerPro(args) {
  const resto = [...args];
  let dias = 30;
  if (resto.length && !["pago", "cortesia"].includes(resto[0])) {
    const texto = resto.shift();
    dias = /^\d{1,4}$/.test(texto) ? Number(texto) : 0;
    if (dias < 1 || dias > 3650) return { erro: `Dias inválidos: "${texto}". Diga um número inteiro, de 1 a 3650.` };
  }
  const tipo = resto.shift() ?? "cortesia";
  if (tipo === "cortesia") {
    if (resto.length) return { erro: "Cortesia não leva valor. Se a pessoa pagou, use: pago <valor>." };
    return { dias, origem: "cortesia", valor: null };
  }
  if (tipo !== "pago") return { erro: `Não entendi "${tipo}". Depois dos dias, use só: pago <valor>.` };
  const [texto, ...sobra] = resto;
  if (texto === undefined) return { erro: "Diga quanto foi pago pelo período. Exemplo: pro ana.souza 30 pago 49,90" };
  const valor = /^\d{1,6}([.,]\d{1,2})?$/.test(texto) ? Number(texto.replace(",", ".")) : 0;
  if (!(valor > 0) || sobra.length) {
    return { erro: "Valor inválido. Use só números, sem R$ e sem ponto de milhar. Exemplo: 49,90" };
  }
  return { dias, origem: "assinatura", valor };
}

// ---------- Comandos ----------

if (basename(process.argv[1] ?? "") === "acesso.mjs") await principal();

async function principal() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) parar("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.producao (ou no .env.local, para o banco de teste).");

  const supabase = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
  const [comando, ...args] = process.argv.slice(2);

  function parar(msg) {
    console.error(`\n✗ ${msg}\n`);
    process.exit(1);
  }

  function lerUsuario(valor) {
    const u = String(valor ?? "").trim().toLowerCase();
    if (!VALIDO.test(u)) parar(`Usuário inválido: "${valor ?? ""}". Use de 3 a 30 letras minúsculas, números, ponto, hífen ou sublinhado.`);
    return u;
  }

  function lerSenha(valor) {
    const s = String(valor ?? "");
    if (s.length < 8) parar("A senha precisa ter pelo menos 8 caracteres.");
    return s;
  }

  async function todos() {
    const lista = [];
    for (let page = 1; ; page++) {
      const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
      if (error) parar(error.message);
      lista.push(...data.users);
      if (data.users.length < 200) return lista;
    }
  }

  async function acharPorUsuario(usuario) {
    const achado = (await todos()).find((u) => u.email === `${usuario}@${DOMINIO}`);
    if (!achado) parar(`Não existe o usuário "${usuario}".`);
    return achado;
  }

  if (comando === "criar") {
    const usuario = lerUsuario(args[0]);
    const senha = lerSenha(args[1]);
    const nome = String(args[2] ?? "").trim() || usuario;
    const { data: criada, error } = await supabase.auth.admin.createUser({
      email: `${usuario}@${DOMINIO}`,
      password: senha,
      email_confirm: true,
      user_metadata: { nome },
    });
    if (error) {
      if (error.code === "email_exists" || error.code === "user_already_exists") parar(`O usuário "${usuario}" já existe.`);
      parar(error.message);
    }
    // A senha aparece antes de ativar o Pro: se o Pro falhar, a conta existe e o acesso não se perde
    console.log(`\n✓ Acesso criado\n  Usuário: ${usuario}\n  Senha:   ${senha}\n  Nome:    ${nome}`);
    const agora = Date.now();
    const ate = somarPro(null, DIAS_CONTA_NOVA, agora);
    const { error: erroPro } = await supabase.from("assinaturas").upsert({
      profissional_id: criada.user.id,
      pro_ate: ate.toISOString(),
      origem: "cortesia",
      valor: null,
      atualizado_em: new Date(agora).toISOString(),
    });
    if (erroPro) {
      parar(`A conta foi criada, mas o Pro não foi ativado. Rode: npm run acesso -- pro ${usuario} ${DIAS_CONTA_NOVA}\n  ${erroPro.message}`);
    }
    console.log(`  Plano:   Pro até ${ate.toLocaleDateString("pt-BR")} (cortesia)\n`);
  } else if (comando === "senha") {
    const usuario = lerUsuario(args[0]);
    const senha = lerSenha(args[1]);
    const conta = await acharPorUsuario(usuario);
    const { error } = await supabase.auth.admin.updateUserById(conta.id, { password: senha });
    if (error) parar(error.message);
    console.log(`\n✓ Senha de "${usuario}" trocada.\n`);
  } else if (comando === "listar") {
    const lista = await todos();
    if (!lista.length) console.log("\nNenhum acesso criado ainda.\n");
    console.log("");
    for (const u of lista) {
      const nome = u.user_metadata?.nome ?? "";
      const sufixo = `@${DOMINIO}`;
      const quem = u.email?.endsWith(sufixo) ? u.email.slice(0, -sufixo.length) : `${u.email} (conta antiga, por e-mail)`;
      const ultimo = u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleString("pt-BR") : "nunca entrou";
      console.log(`  ${quem.padEnd(24)} ${nome.padEnd(28)} último acesso: ${ultimo}`);
    }
    console.log("");
  } else if (comando === "remover") {
    const usuario = lerUsuario(args[0]);
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      parar("Remover apaga prontuários e só funciona num terminal, com alguém confirmando. Nada foi apagado.");
    }
    const conta = await acharPorUsuario(usuario);
    const { data: dona, error: erroNome } = await supabase
      .from("profissionais")
      .select("nome")
      .eq("id", conta.id)
      .maybeSingle();
    if (erroNome) parar(`Não foi possível conferir de quem é a conta. Nada foi apagado. ${erroNome.message}`);
    console.log(`\nIsto apaga para sempre a conta "${usuario}" (${dona?.nome || "sem nome"}) e tudo o que há nela:\n`);
    for (const [tabela, rotulo] of APAGADOS) {
      const { count, error } = await supabase
        .from(tabela)
        .select("id", { count: "exact", head: true })
        .eq("profissional_id", conta.id);
      if (error || count === null) parar(`Não foi possível contar ${rotulo}. Nada foi apagado. ${error?.message ?? ""}`);
      console.log(`  ${String(count).padStart(6)}  ${rotulo}`);
    }
    console.log("\nNão dá para desfazer. Antes, confirme que a psicóloga já guardou uma cópia dos prontuários.");
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    const digitado = await terminal.question("Para apagar, digite o usuário de novo (ou só Enter para desistir): ");
    terminal.close();
    if (digitado.trim() !== usuario) parar("O usuário não bateu. Nada foi apagado.");
    const { error } = await supabase.auth.admin.deleteUser(conta.id);
    if (error) parar(error.message);
    console.log(`\n✓ Acesso "${usuario}" removido.\n`);
  } else if (comando === "pro") {
    const usuario = lerUsuario(args[0]);
    const pedido = lerPro(args.slice(1));
    if (pedido.erro) parar(pedido.erro);
    const conta = await acharPorUsuario(usuario);
    const { data: atual, error: erroLer } = await supabase
      .from("assinaturas")
      .select("pro_ate")
      .eq("profissional_id", conta.id)
      .maybeSingle();
    if (erroLer) parar(`Não foi possível ler o plano atual. Nada mudou. ${erroLer.message}`);
    const agora = Date.now();
    const ate = somarPro(atual?.pro_ate, pedido.dias, agora);
    const { error } = await supabase.from("assinaturas").upsert({
      profissional_id: conta.id,
      pro_ate: ate.toISOString(),
      origem: pedido.origem,
      valor: pedido.valor,
      atualizado_em: new Date(agora).toISOString(),
    });
    if (error) parar(error.message);
    const como = pedido.valor
      ? `pago, ${pedido.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} por ${pedido.dias} dias`
      : `cortesia de ${pedido.dias} dias`;
    console.log(`\n✓ "${usuario}" está no Pro até ${ate.toLocaleDateString("pt-BR")} (${como}).\n`);
  } else if (comando === "gratis") {
    const usuario = lerUsuario(args[0]);
    const conta = await acharPorUsuario(usuario);
    // Um minuto atrás: o relógio daqui pode estar um pouco à frente do banco
    const agora = new Date(Date.now() - 60_000).toISOString();
    // Só encerra o que ainda vale: quem já venceu mantém a data em que o Pro acabou de verdade
    const { data, error } = await supabase
      .from("assinaturas")
      .update({ pro_ate: agora, atualizado_em: agora })
      .eq("profissional_id", conta.id)
      .gt("pro_ate", agora)
      .select("profissional_id");
    if (error) parar(error.message);
    if (!data.length) parar(`"${usuario}" já está no Grátis. Nada mudou.`);
    console.log(`\n✓ "${usuario}" voltou para o Grátis. Nada foi apagado.\n`);
  } else {
    console.log(`
Como usar:
  npm run acesso -- criar <usuario> <senha> "<Nome>"      já vem com o Pro (cortesia de 10 anos)
  npm run acesso -- senha <usuario> <nova-senha>
  npm run acesso -- listar
  npm run acesso -- remover <usuario>
  npm run acesso -- pro <usuario> [dias]                 cortesia (30 dias, se não disser)
  npm run acesso -- pro <usuario> [dias] pago <valor>    pago (valor total pelos dias, ex.: 49,90)
  npm run acesso -- gratis <usuario>
`);
  }
}
