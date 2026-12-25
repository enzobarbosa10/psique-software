// Antes de cada página do sistema: renova a sessão do Supabase e manda quem não entrou para /login.
// É só uma checagem rápida; cada página e ação confere a sessão de novo no servidor.
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { destinoSeguro, linkLogin } from "@/lib/seguranca";
import { falhaPassageira, OPCOES_COOKIE } from "@/lib/supabase/sessao";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  // Diz à página e às ações onde a pessoa está, para voltar ali se a sessão tiver acabado
  request.headers.set("x-caminho", pathname);
  const pedidoOriginal = new Headers(request.headers);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next({ request: { headers: pedidoOriginal } });

  const cookiesNovos = new Map<string, { value: string; options: CookieOptions }>();
  const cabecalhosNovos = new Map<string, string>();
  const supabase = createServerClient(url, key, {
    cookieOptions: OPCOES_COOKIE,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          cookiesNovos.set(name, { value, options });
        });
        Object.entries(headers ?? {}).forEach(([k, v]) => cabecalhosNovos.set(k, v));
      },
    },
  });

  // Toda resposta leva os cookies renovados, inclusive os redirecionamentos: sem isso o navegador
  // ficaria com a chave antiga, já trocada, e a pessoa sairia sem querer.
  const responder = (response: NextResponse) => {
    cookiesNovos.forEach(({ value, options }, name) => response.cookies.set(name, value, options));
    cabecalhosNovos.forEach((v, k) => response.headers.set(k, v));
    return response;
  };
  const seguir = () => responder(NextResponse.next({ request: { headers: request.headers } }));
  const irPara = (destino: string) => responder(NextResponse.redirect(new URL(destino, request.url)));

  const { data, error } = await supabase.auth.getClaims();
  // Não deu para saber se a sessão vale: segue sem mexer nos cookies, e a página mostra o erro
  if (falhaPassageira(error)) return NextResponse.next({ request: { headers: pedidoOriginal } });
  const logada = Boolean(data?.claims?.sub);

  // Só ao abrir páginas. Um envio de formulário segue até a ação, que confere a sessão:
  // redirecionar aqui faria o navegador reenviar para /login tudo o que foi digitado.
  const abrindo = request.method === "GET" || request.method === "HEAD";
  if (!logada && abrindo && pathname.startsWith("/app")) return irPara(linkLogin(pathname));

  if (logada && abrindo && pathname === "/login") {
    // Confere no Supabase se a conta ainda existe: um acesso removido deixa um cookie que
    // parece válido, e sem isso /login e /app ficariam mandando um para o outro sem parar.
    const { error: erroConta } = await supabase.auth.getUser();
    if (falhaPassageira(erroConta)) return seguir();
    if (erroConta) {
      await supabase.auth.signOut({ scope: "local" });
      return seguir();
    }
    return irPara(destinoSeguro(searchParams.get("voltar")));
  }
  return seguir();
}

export const config = {
  matcher: ["/app/:path*", "/login"],
};
