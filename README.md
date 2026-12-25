# Soleira

SaaS para psicólogas organizarem a rotina clínica. Um único projeto Next.js com a landing page e o sistema.

O nome da marca, o WhatsApp, o e-mail, o preço do Pro e o interruptor de lançamento ficam em `src/config/site.ts`.

## Rodar no seu computador

Precisa do Node.js 22 ou mais novo.

```bash
npm install        # instala as dependências (só na primeira vez)
npm run dev        # abre em http://localhost:3000
```

Outros comandos:

```bash
npm run build      # gera a versão de produção (bom para checar erros)
npm run lint       # verifica o código
```

Variáveis de ambiente: copie `.env.example` para `.env.local` e preencha.

### Banco de dados (Supabase)

O projeto Supabase se chama **psique** (região São Paulo). As tabelas estão em `supabase/migrations/` e já foram aplicadas nele; num projeto novo, rode os arquivos em ordem no **SQL Editor**.

- `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (chave pública `sb_publishable_...`): o sistema inteiro usa só essas. Cada psicóloga só vê os próprios dados por causa das regras de RLS no banco.
- `SUPABASE_SERVICE_ROLE_KEY`: só o comando `npm run acesso` usa, no seu computador. O site não precisa dela, então não cadastre na Vercel. Pegue em **Project Settings → API Keys → secret**.

### Antes de abrir o cadastro para o público

No painel do Supabase, em **Authentication**:

1. **URL Configuration**: em *Site URL* ponha o endereço do site publicado; em *Redirect URLs* adicione `http://localhost:3000/**` e `https://SEU-DOMINIO/**`. Sem isso, os links de confirmação e de nova senha não voltam para o site.
2. **SMTP**: o envio de e-mail que vem com o Supabase só entrega para membros da sua equipe no Supabase e tem limite baixo por hora. Para psicólogas de fora conseguirem confirmar a conta, ligue um SMTP próprio (por exemplo, Resend) em *Emails → SMTP Settings*.
3. Crie a rota `/cadastro` e siga a trava em `src/config/site.ts` antes de mudar `launched` para `true`.

## Publicar na Vercel

1. Crie um repositório no GitHub e envie o projeto (`git push`).
2. Em vercel.com, clique em **Add New → Project** e importe o repositório. A Vercel detecta o Next.js sozinha.
3. Em **Settings → Environment Variables**, cadastre as variáveis do `.env.example` que estiver usando.
4. O projeto está ligado ao GitHub na Vercel: `git push` na `main` publica o site, e em outra branch cria uma prévia.
5. Visitas e velocidade aparecem em **Analytics** e **Speed Insights**. Só as páginas públicas são medidas (`src/lib/medicao.ts`); não inclua páginas do sistema nem links de paciente.

Observação: o plano gratuito da Vercel (Hobby) é para uso não comercial. Quando a Soleira começar a cobrar, os termos pedem o plano Pro.

### Ambientes

| Ambiente | Como publicar | Banco |
|---|---|---|
| Local | `npm run dev` | `soleira-teste`, pelo `.env.local` |
| Prévia | `git push` na branch `staging` (ou em outra que não seja a `main`) | `soleira-teste`, só dados inventados |
| Produção | juntar a `staging` na `main` e dar `git push` | `soleira`, dados reais |

- A prévia só abre para quem está logado na sua conta da Vercel.
- Migração nova: rode primeiro no `soleira-teste`, teste na prévia e só depois rode no `soleira`.
- Não use `vercel env pull` por cima do `.env.local`: ele apagaria a `SUPABASE_SERVICE_ROLE_KEY`, que não fica na Vercel.
- As chaves do banco real ficam em `C:\Users\SEU-USUARIO\.soleira\producao.env`, fora do projeto e do OneDrive, que só os comandos `acesso` e `metricas` leem. Para criar contas no banco de teste, use `npm run acesso:teste`.

## Onde está cada coisa

- `src/app/page.tsx`: a landing page
- `src/app/app/`: o sistema (agenda, pacientes, sessões, financeiro, ajustes)
- `src/app/agendar/[slug]/`: o link público de agendamento
- `src/app/responder/[token]/`: o formulário que o paciente responde pelo link
- `src/app/entrar`, `cadastro`, `recuperar-senha`, `auth/callback`: acesso à conta
- `src/actions/`: tudo o que grava no banco (cada ação confere quem está logada)
- `src/lib/`: sessão (`auth.ts`), datas no fuso da psicóloga (`datas.ts`), horários livres (`horarios.ts`)
- `src/components/app/`: peças visuais do sistema
- `src/components/landing/`: peças da landing (sala de espera interativa, cadeira, lista de espera, FAQ, menu)
- `src/app/actions.ts`: grava os e-mails da lista de espera no Supabase
- `supabase/migrations/`: tabelas do banco, regras de acesso (RLS), as duas funções públicas do link de agendamento e a que grava na lista de espera
- `src/content/landing.ts`: todos os textos da landing
- `src/config/site.ts`: nome, contatos, preço e o interruptor `launched`
- `src/app/globals.css`: cores, fontes e curvas de animação (tokens)
- `PRODUCT.md` e `DESIGN.md`: decisões de produto e de visual

## Feedback

O botão **Feedback**, no topo do sistema, grava na tabela `feedbacks` (leia no painel do Supabase, em **Table Editor**).
Para receber um e-mail a cada feedback, crie uma conta gratuita no Resend e cadastre `RESEND_API_KEY` e
`FEEDBACK_EMAIL` (o e-mail da conta do Resend) na Vercel. Sem elas, o feedback é salvo sem aviso.

## Plano Pro

Cada conta pode testar o Pro por 7 dias, uma vez, em **Ajustes → Plano**. Ainda não há cobrança: depois do teste,
quem libera o Pro é você, com `npm run acesso -- pro`. Quando o Pro acaba, a pessoa continua lendo o que criou, mas
não cria nem edita. Quem garante isso é o banco (função `tem_pro` e regras de RLS), não só a tela.
Os 7 dias aparecem em dois lugares: `trialDays` em `src/config/site.ts` e a função `iniciar_teste` no banco.

- **Documentos**: modelos prontos em `src/lib/documentos.ts`. O documento emitido é uma cópia fechada; se sair errado,
  é cancelado. O PDF sai pela impressão do navegador.
- **Formulários**: modelos prontos em `src/lib/formularios.ts`. O paciente responde em `/responder/<código>`, sem conta,
  uma única vez, em até 30 dias.

## Acessos ao sistema

O sistema abre em `/login`, com usuário e senha. O botão “Entrar” da landing leva até ele. Não há cadastro aberto:
quem cria os acessos é você, pelo terminal (precisa da `SUPABASE_SERVICE_ROLE_KEY` no `producao.env`).

```bash
npm run acesso -- criar ana.souza SenhaForte123 "Ana Souza"   # cria um acesso, já no Pro (cortesia de 10 anos)
npm run acesso -- senha ana.souza OutraSenha456               # troca a senha
npm run acesso -- listar                                       # lista quem tem acesso e o último login
npm run acesso -- remover ana.souza                            # apaga a conta e todos os dados dela
npm run acesso -- pro ana.souza 30                             # soma 30 dias de Pro, como cortesia
npm run acesso -- pro ana.souza 30 pago 49,90                  # soma 30 dias pagos (valor total do período)
npm run acesso -- gratis ana.souza                             # volta para o Grátis, sem apagar nada
npm run metricas                                               # testes, assinantes, receita e cancelamentos, só em totais
npm test                                                       # testes automáticos
```

Depois de entrar, a pessoa pode trocar a própria senha em Ajustes.

Por dentro, cada usuário é um e-mail `@usuarios.soleira.invalid`, final reservado que ninguém pode registrar.
Esses endereços não recebem mensagens: quem esquecer a senha precisa que você troque pelo comando acima.
