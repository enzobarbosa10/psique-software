// Termos de uso. Descreve o serviço como ele existe hoje: mudou o plano ou um recurso, mude aqui.
// Os dados do responsável ficam em src/content/legal.ts.
import type { Metadata } from "next";
import Link from "next/link";
import { Contato, Documento, Valor, type Secao } from "@/components/legal/documento";
import { SITE, brl } from "@/config/site";
import { PRELIMINAR } from "@/content/legal";

export const metadata: Metadata = {
  title: "Termos de uso",
  description: `O que a ${SITE.name} faz, o que não faz e as responsabilidades de cada lado.`,
  robots: PRELIMINAR ? { index: false } : undefined,
};

const secoes: Secao[] = [
  {
    id: "servico",
    titulo: "O que o serviço faz",
    corpo: (
      <>
        <p>
          A {SITE.name} é um sistema para psicólogas organizarem o consultório: pacientes, agenda, link de agendamento,
          prontuário e controle de pagamentos. O plano Pro acrescenta documentos e formulários.
        </p>
        <p>
          O que aparece como “em breve” ainda não existe e não faz parte do serviço. A {SITE.name} registra pagamentos, mas não
          cobra pacientes nem recebe dinheiro em nome da psicóloga.
        </p>
      </>
    ),
  },
  {
    id: "limites",
    titulo: "O que o serviço não faz",
    corpo: (
      <>
        <ul>
          <li>
            <strong>Não atende emergências.</strong> Ninguém da {SITE.name} acompanha mensagens, respostas ou agendamentos. Em
            risco imediato, ligue para o SAMU, no 192. Para apoio emocional, o CVV atende no 188.
          </li>
          <li>
            <strong>Não substitui o julgamento clínico.</strong> O sistema não diagnostica, não aplica testes psicológicos e não
            indica tratamento.
          </li>
          <li>
            <strong>Não presta atendimento psicológico.</strong> O atendimento é um acordo entre a psicóloga e o paciente.
          </li>
          <li>
            <strong>Não cumpre obrigações no lugar da psicóloga.</strong> O recibo do sistema, por exemplo, não substitui o
            Receita Saúde.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "conta",
    titulo: "Sua conta",
    corpo: (
      <>
        <p>
          Hoje as contas são criadas por quem administra a {SITE.name}. Não há cadastro aberto. Você recebe um usuário e uma
          senha e pode trocar a senha em <Link href="/app/ajustes">Ajustes</Link>.
        </p>
        <ul>
          <li>A conta é individual. Não divida o acesso, porque quem entra vê todos os prontuários.</li>
          <li>Use uma senha que só você conheça e saia da conta em aparelhos de outras pessoas.</li>
          <li>Se desconfiar que alguém entrou, troque a senha e avise pelo feedback.</li>
        </ul>
      </>
    ),
  },
  {
    id: "responsabilidades",
    titulo: "Responsabilidades da psicóloga",
    corpo: (
      <>
        <ul>
          <li>Ter registro ativo no Conselho Regional de Psicologia e seguir as normas da profissão.</li>
          <li>Responder pelo conteúdo do prontuário, dos formulários e dos documentos que emite.</li>
          <li>
            Decidir quais dados dos pacientes registrar, ter base legal para isso e informar os pacientes. Pela LGPD, essa
            decisão é dela, como explica a <Link href="/privacidade#papeis">política de privacidade</Link>.
          </li>
          <li>Responder aos pedidos dos pacientes sobre os próprios dados, inclusive o acesso ao prontuário.</li>
          <li>
            Guardar o prontuário pelo <Link href="/privacidade#guarda">prazo legal</Link>, mesmo depois de deixar a {SITE.name}.
          </li>
          <li>Baixar cópias dos dados com frequência.</li>
          <li>Conferir a agenda, os valores e os textos antes de usá-los.</li>
        </ul>
        <p>
          Não é permitido usar a {SITE.name} para fins ilegais, tentar acessar contas de outras pessoas ou atrapalhar o
          funcionamento do sistema. No feedback, não escreva dados de pacientes.
        </p>
      </>
    ),
  },
  {
    id: "planos",
    titulo: "Planos Grátis e Pro",
    corpo: (
      <>
        <ul>
          <li>
            <strong>Grátis:</strong> pacientes, prontuário, agenda, financeiro e link de agendamento, sem cartão e sem prazo
            para acabar.
          </li>
          <li>
            <strong>Pro:</strong> acrescenta documentos e formulários por link. O preço anunciado é {brl(SITE.proPrice)} por mês.
          </li>
        </ul>
        <p>
          Cada conta pode testar o Pro uma vez, por {SITE.trialDays} dias, sem cartão. <strong>Ainda não há cobrança:</strong>{" "}
          não existe forma de pagar pelo sistema, e o fim do teste não gera dívida.
        </p>
        <p>
          Quando o Pro acaba, a conta volta para o Grátis. O que foi criado continua disponível para consulta, mas criar e editar
          documentos e formulários pede o Pro ativo.
        </p>
        <p>As regras de pagamento, renovação e cancelamento entram nesta página antes de qualquer cobrança começar.</p>
      </>
    ),
  },
  {
    id: "disponibilidade",
    titulo: "Disponibilidade e cópias",
    corpo: (
      <>
        <p>
          O sistema pode ficar fora do ar por manutenção, falha nossa ou de um fornecedor. Hoje não há garantia de tempo no ar.
          Tenha outra forma de consultar os horários e contatos do dia.
        </p>
        <p>
          <strong>O banco de dados não tem cópia de segurança automática.</strong> Uma falha grave pode causar perda de dados.
          Baixe os seus com frequência em <Link href="/app/dados">Seus dados</Link> e guarde o arquivo em lugar protegido, porque
          ele contém dados de saúde.
        </p>
        <p>Nada nestes termos retira direitos que a lei garante a você.</p>
      </>
    ),
  },
  {
    id: "encerramento",
    titulo: "Encerrar a conta",
    corpo: (
      <>
        <p>Você pode deixar a {SITE.name} quando quiser:</p>
        <ul>
          <li>
            Primeiro, baixe tudo em <Link href="/app/dados">Seus dados</Link> e confira o arquivo. A guarda do prontuário continua
            sendo sua.
          </li>
          <li>Depois, peça a exclusão pelo feedback, dentro do sistema.</li>
          <li>A exclusão apaga do banco a conta e tudo que está nela. Não dá para desfazer.</li>
        </ul>
        <p>
          Prazo de guarda depois de encerrar a conta: <Valor de="prazoGuarda" />.
        </p>
      </>
    ),
  },
  {
    id: "mudancas",
    titulo: "Mudanças nestes termos",
    corpo: <p>Quando o serviço ou as regras mudarem, este texto muda junto com a data no topo.</p>,
  },
  {
    id: "contato",
    titulo: "Responsável e contato",
    corpo: (
      <>
        <Contato />
        <p>Quem já tem conta também pode escrever pelo feedback, dentro do sistema.</p>
      </>
    ),
  },
];

export default function Page() {
  return (
    <Documento
      titulo="Termos de uso"
      resumo={`O que esperar da ${SITE.name}, o que ela não faz e o que cabe à psicóloga que usa o sistema.`}
      secoes={secoes}
      outra={{ href: "/privacidade", rotulo: "Política de privacidade" }}
    />
  );
}
