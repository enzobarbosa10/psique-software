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
  tagline: "Agenda, prontuário e financeiro para psicólogas",
  description:
    "O paciente marca sozinho pelo seu link, e a semana, o prontuário e os pagamentos ficam num lugar só. Essencial grátis para sempre, com acesso por convite.",
  // Cadastro aberto ao público. Hoje o acesso é por convite: mudar para true derruba o build de propósito (veja abaixo).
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

// Trava: ainda não existe a rota /cadastro. Para abrir, crie a rota, troque o pedido de convite (Signup, em
// src/components/landing/ui.tsx) pelo cadastro, revise os textos de src/content/landing.ts e só então apague este bloco.
if (SITE.launched) {
  throw new Error("SITE.launched está true, mas o cadastro não existe. Leia a trava em src/config/site.ts antes de abrir.");
}

// Endereço público do site: variável própria, endereço da branch (nas prévias da Vercel), domínio de
// produção ou máquina local. Sem o da branch, os links criados numa prévia levariam para o site real.
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : "") ||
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
