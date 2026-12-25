import "server-only";
// Quem está usando o sistema. Toda página e toda ação passa por aqui antes de tocar no banco.
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { linkLogin } from "@/lib/seguranca";
import { createClient } from "@/lib/supabase/server";
import { falhaPassageira } from "@/lib/supabase/sessao";

// Vai para o login e, depois de entrar, volta para a página atual (o proxy informa qual é)
async function pedirLogin(): Promise<never> {
  redirect(linkLogin((await headers()).get("x-caminho")));
}

export const sessao = cache(async () => {
  // Dado clínico nunca entra em pré-renderização nem em pré-busca: só num pedido real
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  // Falha de rede não é falta de sessão: mandar para o login aqui faria as duas páginas se alternarem sem parar
  if (falhaPassageira(error)) throw new Error(`Não foi possível conferir a sessão (${error?.status ?? "sem código"}).`);
  const id = data?.claims?.sub;
  if (!id) return pedirLogin();
  return { supabase, id, email: String(data.claims.email ?? "") };
});

export const perfil = cache(async () => {
  const { supabase, id } = await sessao();
  const { data, error } = await supabase.from("profissionais").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Não foi possível carregar o perfil (${error.code || "sem código"}).`);
  if (!data) {
    // Sem perfil: ou o acesso foi removido (vai para o login, onde o proxy limpa o cookie) ou é defeito nosso
    const { error: erroConta } = await supabase.auth.getUser();
    if (erroConta && !falhaPassageira(erroConta)) return pedirLogin();
    throw new Error("Conta sem perfil em profissionais.");
  }
  return data;
});
