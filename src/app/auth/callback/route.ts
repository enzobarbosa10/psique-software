// Volta dos links de e-mail (confirmar conta, nova senha): troca o código por uma sessão.
import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { destinoSeguro } from "@/lib/seguranca";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const supabase = await createClient();
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const tipo = searchParams.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && tipo
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo })
      : { error: true };

  const destino = error ? "/login" : destinoSeguro(searchParams.get("next"));
  // A resposta leva o cookie da sessão: não pode ficar guardada em nenhum lugar no caminho
  return NextResponse.redirect(`${origin}${destino}`, { headers: { "Cache-Control": "private, no-store" } });
}
