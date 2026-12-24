// Acesso por usuário e senha. O Supabase Auth só trabalha com e-mail, então cada usuário
// vira um e-mail interno (ana.souza -> ana.souza@usuarios.psique.app). Ninguém vê esse
// endereço e nenhum e-mail é enviado para ele. O mesmo formato é usado em scripts/acesso.mjs.
export const DOMINIO_USUARIOS = "usuarios.psique.app";

// Letras minúsculas, números, ponto, hífen e sublinhado; de 3 a 30 caracteres
export const USUARIO_VALIDO = /^[a-z0-9](?:[a-z0-9._-]{1,28})[a-z0-9]$/;

export function normalizarUsuario(valor: string) {
  return valor.trim().toLowerCase();
}

export function emailDoUsuario(usuario: string) {
  return `${usuario}@${DOMINIO_USUARIOS}`;
}

// Mostra o usuário em vez do e-mail interno (contas antigas com e-mail real aparecem inteiras)
export function usuarioDoEmail(email: string) {
  const sufixo = `@${DOMINIO_USUARIOS}`;
  return email.endsWith(sufixo) ? email.slice(0, -sufixo.length) : email;
}
