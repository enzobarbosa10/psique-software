import "server-only";
// Quem está usando o sistema. Toda página e toda ação passa por aqui antes de tocar no banco.
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const sessao = cache(async () => {
  // Dado clínico nunca entra em pré-renderização nem em pré-busca: só num pedido real
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) redirect("/login");
  return { supabase, id, email: String(data.claims.email ?? "") };
});

export const perfil = cache(async () => {
  const { supabase, id } = await sessao();
  const { data } = await supabase.from("profissionais").select("*").eq("id", id).single();
  if (!data) redirect("/login");
  return data;
});
