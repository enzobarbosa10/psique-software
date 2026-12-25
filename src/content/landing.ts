// Textos da landing page. Todos originais: edite à vontade.
// O acesso é por convite. Recurso novo no ar: mude "available" para true aqui e a página inteira acompanha.
import { SITE, brl } from "@/config/site";

export type Plan = "free" | "pro";

export type Feature = {
  id: string;
  title: string;
  text: string;
  plan: Plan;
  // true aparece como "Pronto"; false, como "Em breve". Só marque true o que já funciona no site publicado.
  available: boolean;
};

export const features: Feature[] = [
  {
    id: "agenda",
    title: "Agenda semanal",
    text: "Marque, remarque e cancele em poucos toques. Folgas e horários bloqueados não aparecem para o paciente.",
    plan: "free",
    available: true,
  },
  {
    id: "site",
    title: "Link de agendamento",
    text: "O paciente marca, remarca ou cancela sozinho, no prazo que você definir. Ele não vê quem mais você atende.",
    plan: "free",
    available: true,
  },
  {
    id: "pacientes",
    title: "Pacientes e prontuário",
    text: "Contato, observações e o registro de cada sessão, em ordem, na ficha do paciente. Sem planilha nem caderno.",
    plan: "free",
    available: true,
  },
  {
    id: "financeiro",
    title: "Financeiro",
    text: "Anote cada pagamento e veja quanto entrou no mês e quem ainda deve. A mensagem de cobrança vem pronta, e você envia pelo seu WhatsApp.",
    plan: "free",
    available: true,
  },
  {
    id: "exportar",
    title: "Cópia dos seus dados",
    text: "Baixe o que você registrou e guarde onde preferir.",
    plan: "free",
    available: true,
  },
  {
    id: "sala",
    title: "Sala virtual",
    text: `Atendimento por vídeo dentro da ${SITE.name}, no navegador do paciente, sem instalar nada.`,
    plan: "free",
    available: false,
  },
  {
    id: "documentos",
    title: "Recibos e declarações",
    text: "Recibo e declaração de comparecimento a partir de modelos que você edita, prontos para imprimir ou salvar em PDF.",
    plan: "pro",
    available: true,
  },
  {
    id: "formularios",
    title: "Formulários de anamnese",
    text: "Mande um link, o paciente responde pelo celular e as respostas ficam na ficha dele.",
    plan: "pro",
    available: true,
  },
  {
    id: "whatsapp",
    title: "Lembretes automáticos por WhatsApp",
    text: "Confirmação e lembrete da sessão enviados ao paciente sem você digitar nada.",
    plan: "pro",
    available: false,
  },
  {
    id: "transcricao",
    title: "Transcrição de sessão",
    text: "Com o consentimento do paciente, a fala da sessão vira texto para você revisar.",
    plan: "pro",
    available: false,
  },
  {
    id: "ia",
    title: "IA clínica",
    text: "Apoio para rascunhar evoluções e resumos, sempre com a sua revisão.",
    plan: "pro",
    available: false,
  },
];

// Nomes dos recursos em sequência, para a resposta das dúvidas ("ia" mantém a sigla em maiúsculas)
const lista = (disponivel: boolean) =>
  features
    .filter((f) => f.available === disponivel)
    .map((f) => (f.id === "ia" ? f.title : f.title[0].toLowerCase() + f.title.slice(1)))
    .join(", ");

// O que muda para quem é atendido
export const patient: { title: string; text: string; available: boolean }[] = [
  {
    title: "Marca sem criar conta",
    text: "Abre o seu link no navegador do celular, escolhe um horário livre e deixa nome e telefone. Não precisa de cadastro, senha nem aplicativo.",
    available: true,
  },
  {
    title: "Remarca ou cancela pelo link da sessão",
    text: "Se surgir um imprevisto, troca o horário ali mesmo, até o prazo que você definir. Sua agenda acompanha.",
    available: true,
  },
  {
    title: "Responde a anamnese no celular",
    text: "Quando você envia um formulário do plano Pro, ele abre o link e responde no tempo dele, também sem conta.",
    available: true,
  },
  {
    title: "Recebe lembrete automático no WhatsApp",
    text: "Por enquanto o sistema não envia mensagens: quem escreve para o paciente é você.",
    available: false,
  },
];

// Cada frase foi conferida no código. Ao ligar IA, cópia automática ou outro serviço, revise aqui e na política de privacidade.
export const trust = [
  {
    title: "Nenhuma outra psicóloga vê seus pacientes",
    text: "Prontuário é dado de saúde pela LGPD. O próprio banco de dados separa as contas e recusa o acesso de uma aos registros da outra.",
  },
  {
    title: "Conexão criptografada",
    text: "Tudo o que vai do seu aparelho até o sistema passa por conexão protegida (HTTPS).",
  },
  {
    title: "Seus dados saem com você",
    text: "Baixe uma cópia quando quiser. Ainda não fazemos cópia de segurança automática, então guarde a sua com frequência.",
  },
  {
    title: "Nada vai para inteligência artificial",
    text: `A ${SITE.name} não usa IA hoje. O que você e seus pacientes escrevem não é enviado a nenhum modelo.`,
  },
];

// Uma sessão acompanhada do link ao pagamento. Os dados ao lado de cada passo são de exemplo.
// "soon" é a parte do passo que ainda não existe: aparece com o selo "Em breve".
export const journey: {
  id: "link" | "agenda" | "sala" | "prontuario" | "financeiro";
  when: string;
  title: string;
  text: string;
  soon?: string;
}[] = [
  {
    id: "link",
    when: "Dom., 21:40",
    title: "O paciente marca pelo seu link",
    text: "Ele vê só os horários livres, escolhe um e informa nome e telefone. Sem conta, sem aplicativo e sem trocar mensagem com você.",
  },
  {
    id: "agenda",
    when: "Seg., 7:30",
    title: "A sessão já está na sua agenda",
    text: "Você abre o celular e a semana está montada. Remarcar e cancelar também é por ali.",
  },
  {
    id: "sala",
    when: "Ter., 14:00",
    title: "Você atende",
    text: "No consultório ou por vídeo, no aplicativo que você já usa.",
    soon: `Sala virtual dentro da ${SITE.name}.`,
  },
  {
    id: "prontuario",
    when: "Ter., 14:50",
    title: "Registra a sessão no prontuário",
    text: "O registro entra no histórico daquele paciente, em ordem. Nenhuma outra psicóloga tem acesso.",
  },
  {
    id: "financeiro",
    when: "Ter., 14:55",
    title: "E marca o pagamento",
    text: "O valor entra no total do mês, e quem ainda está devendo aparece numa lista só.",
  },
];

// Só depoimentos reais e autorizados. Com a lista vazia, a seção não aparece na página.
export const testimonials: { text: string; author: string }[] = [];

export const faq = [
  {
    q: `Já posso usar a ${SITE.name}?`,
    a: "Sim, com convite. O cadastro ainda não é aberto: deixe seu e-mail na lista e avisamos quando chegar a sua vez. Quem já recebeu usuário e senha entra pelo botão Entrar, no topo da página.",
  },
  {
    q: "O que já funciona e o que ainda vem?",
    a: `Pronto: ${lista(true)}. Em breve, ainda sem data: ${lista(false)}.`,
  },
  {
    q: "O paciente precisa criar conta ou baixar aplicativo?",
    a: "Não. Ele abre o link que você manda, no navegador do celular ou do computador. Para marcar, escolhe um horário livre e informa nome e telefone. Para remarcar ou cancelar, usa o link da própria sessão.",
  },
  {
    q: "O plano grátis é grátis mesmo?",
    a: "É. Agenda, link de agendamento, pacientes, prontuário e financeiro não custam nada, não têm prazo para acabar e não pedem cartão. A sala virtual vai entrar no plano grátis quando ficar pronta.",
  },
  {
    q: `Como funciona o teste de ${SITE.trialDays} dias do Pro?`,
    a: `Quem já tem conta liga o teste uma vez, sem cartão, e usa recibos, declarações e formulários por ${SITE.trialDays} dias. Depois a conta volta para o Grátis: o que você criou continua lá para consultar, mas criar e editar esses itens pede o Pro.`,
  },
  {
    q: "Já dá para assinar o Pro?",
    a: `Ainda não. O preço previsto é ${brl(SITE.proPrice)} por mês, sem fidelidade. O teste não vira cobrança.`,
  },
  {
    q: "Os dados dos meus pacientes ficam seguros?",
    a: "O banco de dados separa cada conta, a conexão é criptografada e os registros de erro do site não guardam nome nem texto clínico. Dois pontos para você saber: quem administra o sistema tem acesso técnico ao banco, para manter o serviço, e ainda não há cópia de segurança automática. Baixe a sua cópia com frequência.",
  },
  {
    q: "Funciona no celular?",
    a: "Funciona. As telas foram feitas primeiro para o celular e abrem também no tablet e no computador, direto no navegador. Não precisa instalar aplicativo.",
  },
  {
    q: `A ${SITE.name} substitui minhas obrigações de registro com o CFP?`,
    a: `Não. A ${SITE.name} ajuda a manter seus registros organizados. A responsabilidade técnica pelo conteúdo do prontuário continua sendo sua, conforme as normas do Conselho Federal de Psicologia.`,
  },
];
