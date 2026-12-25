"use client";

// Última barreira: a própria moldura do site falhou. Traz html, body e estilos próprios,
// porque o CSS global não chega aqui. O erro não é mostrado nem registrado.
const CSS = `
  body { margin: 0; background: #f4f8f5; color: #10302a; font: 18px/1.6 system-ui, sans-serif; }
  main { box-sizing: border-box; max-width: 36rem; min-height: 100vh; margin: 0 auto; padding: 56px 20px;
    display: flex; flex-direction: column; justify-content: center; }
  h1 { margin: 0; font-size: 32px; line-height: 1.1; }
  p { margin: 12px 0 0; color: #3b554d; }
  div { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
  button, a { box-sizing: border-box; min-height: 48px; padding: 8px 20px; border: 2px solid #10302a; border-radius: 10px;
    font: bold 16px/28px system-ui, sans-serif; text-decoration: none; cursor: pointer; }
  button { background: #10302a; color: #fff; }
  a { background: #fff; color: #10302a; }
  :focus-visible { outline: 3px solid #10302a; outline-offset: 3px; }
`;

export default function ErroGlobal({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <head>
        <title>Não conseguimos abrir o site</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{CSS}</style>
      </head>
      <body>
        <main role="alert">
          <h1>Não conseguimos abrir o site</h1>
          <p>Algo falhou do nosso lado ou na sua conexão. Confira a internet e tente de novo em alguns minutos.</p>
          <div>
            <button type="button" onClick={() => retry()}>
              Tentar de novo
            </button>
            {/* Link comum de propósito: recarrega tudo do zero */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/">Ir para a página inicial</a>
          </div>
        </main>
      </body>
    </html>
  );
}
