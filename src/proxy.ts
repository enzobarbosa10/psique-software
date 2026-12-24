// Antes de cada página do sistema: renova a sessão do Supabase e manda quem não entrou para /login.
// É só uma checagem rápida; cada página e ação confere a sessão de novo no servidor.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const logada = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!logada && pathname.startsWith("/app")) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/login";
    destino.search = `?voltar=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(destino);
  }
  if (logada && pathname === "/login") {
    // Confere no Supabase se a conta ainda existe: um acesso removido deixa um cookie que
    // parece válido, e sem isso /login e /app ficariam mandando um para o outro sem parar.
    const { error } = await supabase.auth.getUser();
    if (error) {
      await supabase.auth.signOut({ scope: "local" });
      return response;
    }
    const destino = request.nextUrl.clone();
    destino.pathname = "/app";
    destino.search = "";
    return NextResponse.redirect(destino);
  }
  return response;
}

export const config = {
  matcher: ["/app/:path*", "/login"],
};
