// Cria e gerencia os acessos (usuário e senha) ao sistema. Roda no seu computador,
// com a chave secreta do .env.local; nada disso vai para o site.
//
//   npm run acesso -- criar <usuario> <senha> "<Nome da psicóloga>"
//   npm run acesso -- senha <usuario> <nova-senha>
//   npm run acesso -- listar
//   npm run acesso -- remover <usuario>      (apaga a conta e todos os dados dela)
//
// O usuário é o que a pessoa digita em /login: letras minúsculas, números, ponto, hífen ou sublinhado.
import { createClient } from "@supabase/supabase-js";

// Mesmo formato de src/lib/usuario.ts
const DOMINIO = "usuarios.psique.app";
const VALIDO = /^[a-z0-9](?:[a-z0-9._-]{1,28})[a-z0-9]$/;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !chave) parar("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local.");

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
  const email = `${usuario}@${DOMINIO}`;
  const achado = (await todos()).find((u) => u.email === email);
  if (!achado) parar(`Não existe o usuário "${usuario}".`);
  return achado;
}

if (comando === "criar") {
  const usuario = lerUsuario(args[0]);
  const senha = lerSenha(args[1]);
  const nome = String(args[2] ?? "").trim() || usuario;
  const { error } = await supabase.auth.admin.createUser({
    email: `${usuario}@${DOMINIO}`,
    password: senha,
    email_confirm: true,
    user_metadata: { nome },
  });
  if (error) {
    if (error.code === "email_exists" || error.code === "user_already_exists") parar(`O usuário "${usuario}" já existe.`);
    parar(error.message);
  }
  console.log(`\n✓ Acesso criado\n  Usuário: ${usuario}\n  Senha:   ${senha}\n  Nome:    ${nome}\n`);
} else if (comando === "senha") {
  const usuario = lerUsuario(args[0]);
  const senha = lerSenha(args[1]);
  const conta = await acharPorUsuario(usuario);
  const { error } = await supabase.auth.admin.updateUserById(conta.id, { password: senha });
  if (error) parar(error.message);
  console.log(`\n✓ Senha de "${usuario}" trocada.\n`);
} else if (comando === "listar") {
  const sufixo = `@${DOMINIO}`;
  const lista = await todos();
  if (!lista.length) console.log("\nNenhum acesso criado ainda.\n");
  console.log("");
  for (const u of lista) {
    const nome = u.user_metadata?.nome ?? "";
    const quem = u.email?.endsWith(sufixo) ? u.email.slice(0, -sufixo.length) : `${u.email} (conta antiga, por e-mail)`;
    const ultimo = u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleString("pt-BR") : "nunca entrou";
    console.log(`  ${quem.padEnd(24)} ${nome.padEnd(28)} último acesso: ${ultimo}`);
  }
  console.log("");
} else if (comando === "remover") {
  const usuario = lerUsuario(args[0]);
  const conta = await acharPorUsuario(usuario);
  const { error } = await supabase.auth.admin.deleteUser(conta.id);
  if (error) parar(error.message);
  console.log(`\n✓ Acesso "${usuario}" removido.\n`);
} else {
  console.log(`
Como usar:
  npm run acesso -- criar <usuario> <senha> "<Nome>"
  npm run acesso -- senha <usuario> <nova-senha>
  npm run acesso -- listar
  npm run acesso -- remover <usuario>
`);
}
