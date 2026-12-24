// Configurações da marca: troque aqui e o site inteiro acompanha.
type SiteConfig = {
  name: string;
  headline: string;
  tagline: string;
  description: string;
  launched: boolean;
  whatsapp: string;
  whatsappMessage: string;
  proPrice: number;
  trialDays: number;
  contactEmail: string;
};

export const SITE: SiteConfig = {
  // Nome do produto (aparece no logo, títulos e textos)
  name: "Soleira",
  // Título principal da página e da imagem de compartilhamento
  headline: "O paciente escolhe o horário. Você só abre a porta.",
  // Frase curta usada no <title> e no compartilhamento
  tagline: "A rotina do seu consultório, organizada e gratuita",
  description:
    "Pacientes, prontuário, agenda, financeiro e link de agendamento para psicólogas. Em construção, com o essencial grátis para sempre.",
  // Mude para true só quando o cadastro funcionar: troca a lista de espera por "Entrar" e "Criar conta grátis".
  // Ao mudar, revise também os textos de src/content/landing.ts, escritos para antes da abertura.
  launched: false,
  // WhatsApp comercial, só números, com DDI 55 + DDD. Vazio = os links ficam escondidos.
  whatsapp: "",
  whatsappMessage: "Olá! Tenho uma dúvida sobre a Soleira.",
  // Plano Pro
  proPrice: 49,
  trialDays: 7,
  // E-mail de contato. Vazio = o link fica escondido.
  contactEmail: "",
};

// Endereço público do site: variável própria, domínio de produção da Vercel ou máquina local
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

// Monta o link do WhatsApp com a mensagem já escrita (null enquanto não houver número)
export function whatsappLink() {
  if (!SITE.whatsapp) return null;
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(SITE.whatsappMessage)}`;
}

// Formata valores em reais (ex.: "R$ 49"), com espaço que não quebra a linha
export function brl(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);
}
