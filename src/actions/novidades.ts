"use server";

// Avisos da agenda: marcar as novidades como vistas e dispensar os primeiros passos.
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { sessao } from "@/lib/auth";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";

// "ate" é o instante da última novidade que estava na lista: o que chegou depois continua aparecendo
export async function marcarVistas(ate: string, _: Estado): Promise<Estado> {
  const { supabase, id } = await sessao();
  const ms = /^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:\d{2})$/.test(String(ate)) ? Date.parse(ate) : Number.NaN;
  if (Number.isNaN(ms) || ms > Date.now() + 60_000) return falha(ERRO_GERAL);

  // Nunca volta para trás, se outra aba já marcou mais adiante
  const { error } = await supabase
    .from("profissionais")
    .update({ novidades_vistas_em: ate })
    .eq("id", id)
    .lt("novidades_vistas_em", ate);
  if (error) {
    console.error("novidades.vistas", error.code);
    return falha(ERRO_GERAL);
  }
  revalidatePath("/app");
  return sucesso("Marcado como visto.");
}

// Vale para este navegador. O cookie só diz que o cartão foi dispensado.
export async function dispensarPassos(_: Estado): Promise<Estado> {
  await sessao();
  (await cookies()).set("passos_dispensados", "1", {
    path: "/app",
    maxAge: 60 * 60 * 24 * 365,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  revalidatePath("/app");
  return sucesso("Primeiros passos dispensados.");
}
