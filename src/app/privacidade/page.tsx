// Política de privacidade. Descreve só o que o código faz: mudou o que o sistema guarda, mude aqui.
// Os dados do responsável ficam em src/content/legal.ts.
import type { Metadata } from "next";
import Link from "next/link";
import { Contato, Documento, Valor, type Secao } from "@/components/legal/documento";
import { SITE } from "@/config/site";
import { PRELIMINAR } from "@/content/legal";

export const metadata: Metadata = {
  title: "Política de privacidade",
  description: `Quais dados a ${SITE.name} guarda, para quê, onde e como pedir acesso ou exclusão.`,
  robots: PRELIMINAR ? { index: false } : undefined,
};

const secoes: Secao[] = [
  {
    id: "paciente",
    titulo: "Se você é paciente",
    corpo: (
      <>
        <p>
          Sua psicóloga usa a {SITE.name} para organizar o consultório. É ela quem decide quais dados seus registrar e por
          quê. A {SITE.name} guarda esses dados em nome dela.
        </p>
        <ul>
          <li>
            <strong>Ao marcar um horário pelo link</strong>, você informa nome, telefone, o e-mail se quiser e se prefere
            presencial ou online. Isso vai para a agenda e o cadastro de pacientes dela. Quem abre o link vê os horários
            livres, nunca os nomes de outros pacientes.
          </li>
          <li>
            <strong>Ao abrir o link da sua sessão</strong>, você pode ver o horário e, dentro do prazo que ela definiu,
            cancelar ou remarcar. Quem tiver esse link pode fazer o mesmo, então não o compartilhe.
          </li>
          <li>
            <strong>Ao responder um formulário</strong>, suas respostas vão para a ficha que ela mantém sobre você e podem
            incluir dados de saúde. Elas só são gravadas quando você toca em enviar. Depois disso, o link não mostra mais as
            respostas.
          </li>
        </ul>
        <p>
          Ela também pode anotar outros dados sobre você, como o registro das sessões e os pagamentos. Você não precisa de
          conta, e as páginas de agendamento, sessão e formulário não gravam cookies.
        </p>
        <p>
          Para ver, corrigir ou pedir a exclusão dos seus dados, <strong>fale primeiro com a sua psicóloga</strong>. Veja
          também <a href="#direitos">seus direitos</a>.
        </p>
      </>
    ),
  },
  {
    id: "papeis",
    titulo: "Quem decide sobre os dados",
    corpo: (
      <>
        <p>A Lei Geral de Proteção de Dados (LGPD) separa quem decide sobre os dados de quem os trata a pedido de outra pessoa.</p>
        <ul>
          <li>
            <strong>Dados dos pacientes:</strong> a psicóloga é a controladora, ou seja, quem decide. A {SITE.name} é a
            operadora: guarda e mostra os dados para que ela use o sistema.
          </li>
          <li>
            <strong>Dados da conta da psicóloga, dos feedbacks e da lista de espera:</strong> a {SITE.name} é a
            controladora.
          </li>
        </ul>
        <p>Quem responde pela {SITE.name}:</p>
        <Contato />
      </>
    ),
  },
  {
    id: "dados",
    titulo: "Quais dados são tratados",
    corpo: (
      <>
        <h3>Psicóloga com conta</h3>
        <ul>
          <li>Nome, usuário e senha. A senha não fica guardada em texto legível.</li>
          <li>
            CRP, apresentação, horários de atendimento, folgas, valor da sessão e chave Pix, quando ela preenche. Com o link
            de agendamento ligado, nome, CRP, apresentação e horários ficam visíveis para quem o abrir.
          </li>
          <li>Plano da conta, uso do teste do Pro e interesse em assinar.</li>
          <li>Feedbacks enviados e a página de onde vieram.</li>
        </ul>
        <h3>Paciente</h3>
        <ul>
          <li>Nome, telefone, e-mail, data de nascimento, contato de emergência e observações.</li>
          <li>Sessões: data, modalidade, valor e se aconteceu, foi cancelada ou teve falta.</li>
          <li>
            Prontuário escrito pela psicóloga, com as versões anteriores de cada registro e os rascunhos ainda não salvos. É
            dado de saúde, que a LGPD trata como sensível.
          </li>
          <li>Formulários enviados, respostas e o momento em que o paciente concordou em enviá-las.</li>
          <li>Recibos, declarações e pagamentos.</li>
        </ul>
        <p>O contato de emergência pode ser o dado de outra pessoa. Quem o informa deve avisar essa pessoa.</p>
        <h3>Lista de espera</h3>
        <ul>
          <li>E-mail e data de entrada.</li>
        </ul>
        <h3>Registros técnicos</h3>
        <p>
          Os serviços que hospedam o sistema podem registrar endereço IP, tipo de navegador, página acessada e horário. Nos
          registros de erro que o nosso código escreve entram só o nome da operação e o código do erro, sem nomes, telefones
          nem conteúdo clínico.
        </p>
        <h3>Medição de visitas</h3>
        <p>
          Na página inicial, nesta política e nos termos de uso, medimos as visitas e a velocidade de carregamento: página
          aberta, site de origem, país, tipo de aparelho, navegador e tempo de carregamento. A medição não usa cookies e não
          acontece dentro do sistema, no login nem nas páginas de agendamento, sessão e formulário.
        </p>
      </>
    ),
  },
  {
    id: "finalidades",
    titulo: "Para que servem",
    corpo: (
      <>
        <ul>
          <li>
            <strong>Conta da psicóloga:</strong> dar acesso ao sistema e entregar o serviço combinado nos{" "}
            <Link href="/termos">termos de uso</Link>.
          </li>
          <li>
            <strong>Dados dos pacientes:</strong> agenda, prontuário, formulários, documentos e financeiro do consultório. A
            psicóloga define a base legal, que é o motivo previsto na LGPD para usar cada dado.
          </li>
          <li>
            <strong>Feedback:</strong> corrigir problemas, melhorar o sistema e atender pedidos.
          </li>
          <li>
            <strong>Lista de espera:</strong> avisar quando houver acesso para você, com o seu consentimento. Você pode desistir quando quiser.
          </li>
          <li>
            <strong>Registros técnicos:</strong> manter o serviço no ar e investigar erros e abusos.
          </li>
          <li>
            <strong>Medição de visitas:</strong> saber quantas pessoas visitam o site, de onde vêm e se as páginas abrem rápido.
          </li>
        </ul>
        <p>
          Não vendemos dados, não mostramos anúncios e não usamos o que você ou seus pacientes escrevem para treinar
          inteligência artificial.
        </p>
      </>
    ),
  },
  {
    id: "fornecedores",
    titulo: "Quem recebe os dados",
    corpo: (
      <>
        <p>Usamos estes fornecedores para o sistema funcionar:</p>
        <ul>
          <li>
            <strong>Supabase:</strong> banco de dados e login. O banco fica em São Paulo.
          </li>
          <li>
            <strong>Vercel:</strong> hospedagem do site e medição de visitas das páginas públicas. As páginas são montadas nos servidores dela, então os dados mostrados
            ou enviados passam por lá. Esses servidores podem ficar fora do Brasil.
          </li>
          <li>
            <strong>Resend:</strong> usada só se o aviso de feedback por e-mail estiver ligado. O aviso leva o nome da
            psicóloga e o tipo do feedback, sem a mensagem.
          </li>
        </ul>
        <p>
          Também podemos ter de entregar dados por obrigação legal ou ordem judicial. O que a psicóloga compartilha por conta
          própria, como um documento enviado a um paciente, é responsabilidade dela.
        </p>
      </>
    ),
  },
  {
    id: "seguranca",
    titulo: "Como os dados são protegidos",
    corpo: (
      <>
        <ul>
          <li>Cada conta é isolada no banco: uma psicóloga não consegue ler nem alterar os dados de outra.</li>
          <li>A conexão com o site usa HTTPS, e o Supabase informa que criptografa os dados guardados.</li>
          <li>Os links de sessão e de formulário têm um código longo e sorteado. O de formulário vence em 30 dias.</li>
          <li>O sistema não envia conteúdo clínico por e-mail.</li>
        </ul>
        <p>É justo dizer também o que ainda não existe:</p>
        <ul>
          <li>
            <strong>Não há cópia de segurança automática do banco.</strong> A psicóloga deve baixar os dados com frequência em{" "}
            <Link href="/app/dados">Seus dados</Link>, dentro do sistema.
          </li>
          <li>
            A criptografia não é de ponta a ponta. Quem administra o banco tem meios técnicos de acessar o que está guardado.
          </li>
          <li>Não há verificação em duas etapas no login. Use uma senha que você não usa em outro lugar.</li>
        </ul>
        <p>Nenhum sistema é totalmente seguro. Se notar algo estranho, avise pelo contato desta página.</p>
      </>
    ),
  },
  {
    id: "guarda",
    titulo: "Por quanto tempo ficam guardados",
    corpo: (
      <>
        <ul>
          <li>
            <strong>Conta e dados dos pacientes:</strong> enquanto a conta existir. O sistema arquiva pacientes, mas não tem
            botão para apagar o paciente nem o prontuário, por causa do dever de guarda.
          </li>
          <li>
            <strong>Exclusão da conta:</strong> a psicóloga pede pelo feedback, dentro do sistema. A exclusão apaga do banco a
            conta e tudo que está nela, inclusive prontuários, e não pode ser desfeita. É preciso baixar os dados antes.
          </li>
          <li>
            <strong>Depois de encerrar a conta:</strong> prazo de guarda: <Valor de="prazoGuarda" />.
          </li>
          <li>
            <strong>Lista de espera:</strong> não há exclusão automática. O e-mail fica guardado até ser removido, inclusive a
            seu pedido.
          </li>
        </ul>
        <h3>Prontuário</h3>
        <p>
          A Resolução CFP nº 1/2009 pede a guarda dos registros por pelo menos 5 anos, prazo que pode ser maior. A Lei nº
          13.787/2018 fixa no mínimo 20 anos, contados do último registro, para eliminar prontuários de paciente, inclusive
          eletrônicos. No caso de crianças e adolescentes, o Conselho Federal de Psicologia orienta não tomar os 5 anos como
          parâmetro. A guarda é dever da psicóloga e continua depois que ela deixa a {SITE.name}. Em caso de dúvida sobre o
          prazo, ela deve consultar o Conselho Regional.
        </p>
      </>
    ),
  },
  {
    id: "direitos",
    titulo: "Seus direitos e a quem pedir",
    corpo: (
      <>
        <p>
          A LGPD permite pedir, sem custo, a confirmação de que seus dados são tratados, acesso, correção, portabilidade,
          informação sobre com quem foram compartilhados e a exclusão, nos casos previstos em lei. Se você deu
          consentimento, pode retirá-lo.
        </p>
        <ul>
          <li>
            <strong>Paciente:</strong> peça à sua psicóloga. Ela decide e responde. As normas do CFP também garantem seu acesso
            ao prontuário. Se o pedido chegar à {SITE.name}, vamos indicar que é com ela que você deve falar.
          </li>
          <li>
            <strong>Psicóloga:</strong> corrija seus dados em <Link href="/app/ajustes">Ajustes</Link>, baixe tudo em{" "}
            <Link href="/app/dados">Seus dados</Link> e faça os outros pedidos pelo feedback.
          </li>
          <li>
            <strong>Lista de espera:</strong> escreva para <Valor de="email" />.
          </li>
        </ul>
        <p>
          Nem todo pedido de exclusão pode ser atendido: o prontuário, por exemplo, precisa ser guardado pelo prazo legal.
        </p>
        <p>
          Se o pedido não for atendido ou a resposta não resolver, você pode{" "}
          <a href="https://www.gov.br/pt-br/servicos/abrir-requerimento-relacionado-a-lgpd">
            abrir uma petição na Agência Nacional de Proteção de Dados (ANPD)
          </a>
          . Guarde a prova de que falou antes com quem decide sobre os dados, porque ela é exigida.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    titulo: "Cookies",
    corpo: (
      <>
        <p>Só gravamos cookies no navegador de quem entra no sistema:</p>
        <ul>
          <li>
            <strong>Login:</strong> mantém a conta aberta naquele navegador e é apagado quando a psicóloga toca em Sair.
          </li>
          <li>
            <strong>Avisos dispensados:</strong> lembra que ela já fechou um aviso do sistema, para não mostrar de novo.
          </li>
        </ul>
        <p>Não há cookies de anúncio. A medição de visitas das páginas públicas funciona sem cookies.</p>
      </>
    ),
  },
  {
    id: "mudancas",
    titulo: "Mudanças nesta página",
    corpo: <p>Quando o sistema passar a tratar outros dados ou usar outro fornecedor, este texto muda junto com a data no topo.</p>,
  },
];

export default function Page() {
  return (
    <Documento
      titulo="Política de privacidade"
      resumo={`Quais dados a ${SITE.name} guarda, para quê, onde eles ficam e com quem falar sobre eles.`}
      secoes={secoes}
      outra={{ href: "/termos", rotulo: "Termos de uso" }}
    />
  );
}
