# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Next.js (App Router) + TypeScript + Tailwind CSS, um único projeto para landing e sistema. Supabase (Postgres, Auth, Storage) com RLS em todas as tabelas. Deploy na Vercel via GitHub. Sem backend separado nesta fase.

## Users
Psicólogas autônomas no Brasil, em consultório próprio ou atendimento online, que hoje organizam a rotina em agenda de papel, planilha e WhatsApp. Usam principalmente o celular entre um atendimento e outro. O trabalho: saber quem atende quando, registrar a sessão, cobrar sem constrangimento e deixar o paciente marcar sozinho.

## Product Purpose
"Soleira" (nome trocável numa constante) organiza a rotina clínica: pacientes, agenda semanal, link público de agendamento, prontuário por sessão e financeiro básico. Sucesso = a psicóloga cria a conta grátis e deixa de depender da planilha.

## Positioning
Grátis de verdade: pacientes, agenda, financeiro, site de agendamento e sala virtual são gratuitos para sempre, sem cartão. O plano Pro (R$ 49/mês, teste de 7 dias) adiciona WhatsApp, transcrição, IA clínica, instrumentos/formulários e modelos de documentos.

## Operating Context
Celular entre sessões, notebook no fim do dia. Contexto regulado: sigilo profissional (CFP) e LGPD; prontuário é dado sensível de saúde.

## Capabilities and Constraints
- MVP real: auth, pacientes, agenda (criar/remarcar/cancelar, visão semanal), link público de agendamento, prontuário cronológico, financeiro (pagamentos, total do mês, devedores).
- "Em breve", sem fingir que funcionam: cobrança Pix/cartão (Asaas), WhatsApp API oficial, sala virtual (Jitsi), e-mails (Resend). Do Pro, já existem documentos (recibo e declaração) e formulários por link; WhatsApp, transcrição e IA clínica ainda não existem no código.
- Pro no banco: tabela `assinaturas` (a dona só lê). Criar e editar pede Pro ativo, garantido por RLS; ler continua liberado para sempre. Ainda não há pagamento.
- Comparecimento se comprova com declaração, sem sintomas nem diagnóstico (Resolução CFP 06/2019). O recibo não substitui o Receita Saúde. Formulários não aplicam testes psicológicos.
- Nenhum conteúdo clínico em logs. Nenhuma chave secreta no navegador.

## Brand Commitments
Nome "Soleira" em constante. Português do Brasil, tom acolhedor e direto. 100% original: nada de textos, números ou imagens da Corpora ou concorrentes.

## Evidence on Hand
Nenhuma. Sem depoimentos (usar "[depoimento real aqui]"), sem número de clientes, sem logo, sem fotos, sem número de WhatsApp (placeholder na constante). Não inventar métricas nem pessoas.

## Product Principles
1. O essencial é gratuito e completo; o Pro é extra, nunca muro.
2. Sigilo antes de conveniência.
3. Funciona com uma mão, no celular, em dois minutos entre sessões.
4. Honestidade: o que ainda não existe aparece como "em breve".

## Accessibility & Inclusion
WCAG 2.1 AA; respeitar prefers-reduced-motion; navegação completa por teclado.
