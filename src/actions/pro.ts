"use server";

// Teste grátis do Pro, interesse em assinar e o aviso de fim do plano. O banco garante que cada
// conta usa o teste e registra o interesse uma vez só.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { sessao } from "@/lib/auth";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";
import { COOKIE_AVISO } from "@/lib/pro";

export async function iniciarTeste(_: Estado): Promise<Estado> {
  const { supabase } = await sessao();
  const { data, error } = await supabase.rpc("iniciar_teste");
  if (error) {
    console.error("pro.teste", error.code);
    return falha(ERRO_GERAL);
  }
  if (!data) return falha("O teste já foi usado nesta conta, ou o Pro já está ativo.");
  revalidatePath("/app", "layout");
  return sucesso("Teste começado. O Pro já está liberado.");
}

// Só anota que a conta quer assinar. Nada é cobrado.
export async function registrarInteresse(_: Estado): Promise<Estado> {
  const { supabase, id } = await sessao();
  const { error } = await supabase.from("interesses_pro").insert({ profissional_id: id });
  // 23505: já estava registrado, em outra aba ou num toque duplo
  if (error && error.code !== "23505") {
    console.error("pro.interesse", error.code);
    return falha(ERRO_GERAL);
  }
  revalidatePath("/app/plano");
  return sucesso("Pronto, seu interesse foi registrado.");
}

// Lembra que ela fechou o aviso nesta fase. Gravar o cookie já refaz a tela.
export async function fecharAvisoPlano(chave: string) {
  await sessao();
  if (!/^(acabando|acabou)\.\d{1,15}$/.test(chave)) return;
  (await cookies()).set(COOKIE_AVISO, chave, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/app",
    maxAge: 60 * 60 * 24 * 365,
  });
}
