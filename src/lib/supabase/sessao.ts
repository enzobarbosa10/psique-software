// Regras da sessão usadas pelo proxy e pelo servidor (os dois precisam gravar o cookie igual).
import { isAuthError, isAuthRetryableFetchError } from "@supabase/supabase-js";

// Não existe cliente do Supabase no navegador, então nenhum script da página precisa ler o cookie.
// O nome do cookie não muda: sessões já abertas continuam e ganham a proteção na próxima renovação.
export const OPCOES_COOKIE = {
  path: "/",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
};

// Supabase fora do ar, rede ou excesso de pedidos: não quer dizer que a pessoa saiu
export function falhaPassageira(error: unknown) {
  return (
    isAuthRetryableFetchError(error) ||
    (isAuthError(error) && (error.status === 429 || error.name === "AuthUnknownError"))
  );
}
