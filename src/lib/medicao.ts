// Quais páginas entram na medição de visitas. É uma lista do que pode: o sistema, o login e os links de paciente
// (/agendar, /sessao, /responder) ficam de fora, porque o endereço deles é uma chave ou identifica alguém.
const PAGINAS_MEDIDAS = ["/", "/privacidade", "/termos"];

// Endereço que pode ser enviado, ou null para não enviar nada. Depois de "?" só ficam as marcas de campanha (utm_).
export function enderecoMedido(endereco: string) {
  if (!URL.canParse(endereco)) return null;
  const url = new URL(endereco);
  if (!PAGINAS_MEDIDAS.includes(url.pathname)) return null;
  for (const chave of [...url.searchParams.keys()]) {
    if (!chave.startsWith("utm_")) url.searchParams.delete(chave);
  }
  url.hash = "";
  return url.toString();
}
