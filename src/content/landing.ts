// Textos da landing page. Todos originais: edite à vontade.
// O sistema ainda não abriu: segurança e dúvidas estão no futuro. Revise ao mudar SITE.launched.
import { SITE } from "@/config/site";

export type Plan = "free" | "pro";

export type Feature = {
  id: string;
  title: string;
  text: string;
  plan: Plan;
  // false = ainda não existe no sistema; enquanto houver algum, a seção de planos avisa que está em construção
  available: boolean;
};

export const features: Feature[] = [
  {
    id: "pacientes",
    title: "Pacientes e prontuário",
    text: "Contato, observações e o registro de cada sessão, em ordem, na ficha do paciente. Sem planilha nem caderno.",
    plan: "free",
    available: false,
  },
  {
    id: "agenda",
    title: "Agenda semanal",
    text: "Marque, remarque e cancele em poucos toques. A semana inteira cabe na tela do celular.",
    plan: "free",
    available: false,
  },
  {
    id: "financeiro",
    title: "Financeiro",
    text: "Registre cada pagamento e veja quanto entrou no mês e quem ainda deve, sem fazer conta.",
    plan: "free",
    available: false,
  },
  {
    id: "site",
    title: "Link de agendamento",
    text: "Um link seu para o paciente marcar sozinho num horário livre. Ele não vê quem mais você atende.",
    plan: "free",
    available: false,
  },
  {
    id: "sala",
    title: "Sala virtual",
    text: `Atenda por vídeo direto da ${SITE.name}. O paciente entra pelo navegador, sem instalar nada.`,
    plan: "free",
    available: false,
  },
  {
    id: "whatsapp",
    title: "Lembretes por WhatsApp",
    text: "O paciente recebe confirmação e lembrete da sessão no WhatsApp, sem você digitar nada.",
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
    text: "Apoio para rascunhar evoluções e resumos. Você sempre revisa e decide o que fica.",
    plan: "pro",
    available: false,
  },
  {
    id: "instrumentos",
    title: "Instrumentos e formulários",
    text: "Envie formulários de anamnese e acompanhe as respostas no prontuário.",
    plan: "pro",
    available: false,
  },
  {
    id: "documentos",
    title: "Modelos de documentos",
    text: "Recibos, declarações e atestados de comparecimento a partir de modelos editáveis.",
    plan: "pro",
    available: false,
  },
];

export const trust = [
  {
    title: "Só você vê seus pacientes",
    text: "Prontuário é dado de saúde pela LGPD. Cada conta vai ficar isolada no banco de dados: nenhuma outra psicóloga acessa seus registros.",
  },
  {
    title: "Dados criptografados",
    text: "A conexão vai ser protegida (HTTPS) e os dados vão ficar criptografados no servidor.",
  },
  {
    title: "Backup",
    text: "O banco terá cópias de segurança para você não perder o histórico clínico.",
  },
  {
    title: "Seus dados não vão treinar IA",
    text: "Nada do que você ou seus pacientes escreverem será usado para treinar modelos de inteligência artificial.",
  },
];

// Uma sessão acompanhada do link ao pagamento. Os dados ao lado de cada passo são de exemplo.
export const journey = [
  {
    id: "link",
    when: "Dom., 21:40",
    title: "O paciente marca pelo seu link",
    text: "Ele vê só os horários livres, escolhe um e informa nome e contato. Tudo sem trocar mensagem com você.",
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
    text: "No consultório ou na sala virtual, por vídeo direto da Soleira, sem instalar nada.",
  },
  {
    id: "prontuario",
    when: "Ter., 14:50",
    title: "Registra a sessão no prontuário",
    text: "O registro entra no histórico daquele paciente, em ordem. Só você tem acesso.",
  },
  {
    id: "financeiro",
    when: "Ter., 14:55",
    title: "E marca o pagamento",
    text: "O valor entra no total do mês, e quem ainda está devendo aparece numa lista só.",
  },
] as const;

// Só depoimentos reais e autorizados. Com a lista vazia, a seção não aparece na página.
export const testimonials: { text: string; author: string }[] = [];

export const faq = [
  {
    q: `Já posso usar a ${SITE.name}?`,
    a: `Ainda não. O sistema está em construção, e esta página mostra o que a ${SITE.name} vai oferecer na abertura e depois dela. Entre na lista de espera e avisamos por e-mail quando abrir.`,
  },
  {
    q: "O plano grátis vai ser grátis mesmo?",
    a: "Sim. Pacientes, prontuário, agenda, financeiro, link de agendamento e sala virtual não vão custar nada nem ter prazo para acabar. Você não vai precisar cadastrar cartão.",
  },
  {
    q: `Como vai funcionar o teste de ${SITE.trialDays} dias do Pro?`,
    a: `Os recursos Pro estão em construção. Quando forem lançados, você poderá ativar o Pro e usar tudo por ${SITE.trialDays} dias. Se não continuar, sua conta voltará para o plano grátis sem perder nenhum dado.`,
  },
  {
    q: "Meus dados e os dos meus pacientes vão ficar seguros?",
    a: "Cada conta será isolada no banco de dados, para que nenhuma psicóloga veja pacientes de outra. A conexão será criptografada e o conteúdo clínico ficará fora dos registros de sistema.",
  },
  {
    q: "Como o paciente vai agendar pelo link?",
    a: "Você vai definir seus horários de atendimento e compartilhar o link. O paciente verá só os horários livres, escolherá um e informará nome e contato. A sessão aparecerá na sua agenda.",
  },
  {
    q: "Vai funcionar no celular?",
    a: `Vai. A ${SITE.name} está sendo feita primeiro para a tela do celular, e funciona também no computador, direto no navegador. Não precisa instalar aplicativo.`,
  },
  {
    q: `A ${SITE.name} vai substituir minhas obrigações de registro com o CFP?`,
    a: `Não. A ${SITE.name} vai ajudar a manter seus registros organizados. A responsabilidade técnica pelo conteúdo do prontuário continua sendo sua, conforme as normas do Conselho Federal de Psicologia.`,
  },
  {
    q: "Vou poder cancelar o Pro quando quiser?",
    a: "Vai. O Pro será mensal, sem fidelidade. Ao cancelar, você continuará no plano grátis com todos os seus dados.",
  },
];
