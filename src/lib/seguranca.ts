// Regras puras de segurança: para onde o login pode voltar e os cabeçalhos do site.
// Sem "@/" aqui: next.config.ts também importa este arquivo.

// Só aceita voltar para uma página do próprio sistema. É uma lista do que pode (/app e trechos com
// letras, números, "-" e "_"), então "//site", "/\site", códigos com "%" e quebras de linha não passam.
// O que vem depois de "?" ou "#" é descartado: a busca pode ter o nome de um paciente.
export function destinoSeguro(valor: unknown) {
  if (typeof valor !== "string" || valor.length > 300) return "/app";
  const caminho = valor.split(/[?#]/)[0];
  return /^\/app(?:\/[A-Za-z0-9_-]+)*$/.test(caminho) ? caminho : "/app";
}

// Endereço do login, lembrando a página onde a pessoa estava
export function linkLogin(caminho: unknown) {
  const destino = destinoSeguro(caminho);
  return destino === "/app" ? "/login" : `/login?voltar=${encodeURIComponent(destino)}`;
}

// Política de conteúdo. O Next escreve scripts e estilos dentro da página, e o nonce não funciona com
// páginas pré-renderizadas em parte (cacheComponents), por isso o 'unsafe-inline'.
// Serviço externo novo no navegador (imagem, script, fonte, vídeo) precisa ser liberado aqui.
export function politicaConteudo(dev: boolean) {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "frame-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export function cabecalhosSeguranca(dev: boolean) {
  return [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: politicaConteudo(dev) },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000" }]),
      ],
    },
    {
      // O endereço dessas páginas é uma chave: não vai para outros sites nem para buscadores.
      // Fica por último porque, no Next, a última regra vence.
      source: "/(responder|sessao|auth)/:path*",
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    },
  ];
}
