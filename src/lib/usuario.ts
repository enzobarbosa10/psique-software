// Acesso por usuário e senha. O Supabase Auth só trabalha com e-mail, então cada usuário
// vira um e-mail interno (ana.souza -> ana.souza@usuarios.soleira.invalid). Ninguém vê esse
// endereço. ".invalid" é reservado e não pode ser registrado, então nenhum e-mail de senha
// chega a terceiros. O mesmo formato é usado em scripts/acesso.mjs.
export const DOMINIO_USUARIOS = "usuarios.soleira.invalid";

// Domínio de antes da troca de nome, que é de outra empresa. Só vale até rodar
// "npm run acesso -- migrar --confirmar"; depois disso, apague esta constante e seus usos.
export const DOMINIO_ANTIGO = "usuarios.psique.app";

// Letras minúsculas, números, ponto, hífen e sublinhado; de 3 a 30 caracteres
export const USUARIO_VALIDO = /^[a-z0-9](?:[a-z0-9._-]{1,28})[a-z0-9]$/;

export function normalizarUsuario(valor: string) {
  return valor.trim().toLowerCase();
}

export function emailDoUsuario(usuario: string, dominio = DOMINIO_USUARIOS) {
  return `${usuario}@${dominio}`;
}

// Mostra o usuário em vez do e-mail interno (contas antigas com e-mail real aparecem inteiras)
export function usuarioDoEmail(email: string) {
  const sufixo = [DOMINIO_USUARIOS, DOMINIO_ANTIGO].map((d) => `@${d}`).find((s) => email.endsWith(s));
  return sufixo ? email.slice(0, -sufixo.length) : email;
}
