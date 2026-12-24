---
name: Soleira
description: A semana da psicóloga como uma sala de espera. Cada cadeira é um horário; cadeira vazia é horário livre.
colors:
  ink: "#10302a"
  ink-soft: "#3b554d"
  parede: "#f4f8f5"
  tinta: "#0c6a50"
  tinta-clara: "#cfe6dc"
  piso: "#d3ddd6"
  piso-fundo: "#b9c7be"
  livre: "#f2552c"
  ocupada: "#f6a3bb"
  gratis: "#f8c42e"
  objeto: "#2459c9"
  placeholder: "#4c6660"
  erro: "#9c1c15"
  erro-borda: "#b3261e"
  white: "#ffffff"
typography:
  display:
    fontFamily: "Gabarito, Hanken Grotesk, sans-serif"
    fontSize: "clamp(2.75rem, 6.1vw, 5.5rem)"
    fontWeight: 800
    lineHeight: 0.96
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Gabarito, Hanken Grotesk, sans-serif"
    fontSize: "64px"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  headline-tablet:
    fontFamily: "Gabarito, Hanken Grotesk, sans-serif"
    fontSize: "56px"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  headline-mobile:
    fontFamily: "Gabarito, Hanken Grotesk, sans-serif"
    fontSize: "38px"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  price:
    fontFamily: "Gabarito, Hanken Grotesk, sans-serif"
    fontSize: "clamp(6rem, 15vw, 13rem)"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.04em"
  chair-time:
    fontFamily: "Gabarito, Hanken Grotesk, sans-serif"
    fontSize: "36px"
    fontWeight: 700
  wordmark:
    fontFamily: "Gabarito, Hanken Grotesk, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Gabarito, Hanken Grotesk, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  subtitle:
    fontFamily: "Gabarito, Hanken Grotesk, sans-serif"
    fontSize: "20px"
    fontWeight: 700
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.625
  small:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
  note:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
rounded:
  controle: "10px"
  painel: "16px"
spacing:
  page-x: "20px"
  page-x-lg: "56px"
  container: "1440px"
  section: "80px"
  section-lg: "128px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.controle}"
    height: "56px"
    padding: "0 24px"
  button-primary-hover:
    backgroundColor: "{colors.tinta}"
  seat-action:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.controle}"
    height: "44px"
    padding: "0 16px"
  seat-action-booked:
    backgroundColor: "{colors.ocupada}"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.controle}"
    height: "56px"
    padding: "0 16px"
  confirmation:
    backgroundColor: "{colors.gratis}"
    textColor: "{colors.ink}"
    rounded: "{rounded.controle}"
    padding: "16px 20px"
  panel:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.painel}"
    padding: "20px"
---

# Design System: Soleira

## Overview

**Creative North Star: "A Sala de Espera"**

O consultório brasileiro de parede em duas cores: clara em cima, barra de tinta a óleo verde embaixo, piso cinza-esverdeado. Encostadas na barra, cadeiras de concha. Cada cadeira é um horário da semana, e a vazia é a que o paciente pode marcar.

Quem ocupa a cadeira nunca aparece. Fica só um objeto: uma bolsa, uns livros, um guarda-chuva. É o sigilo virando desenho, e por isso não há pessoas ilustradas nem fotos de gente.

O sistema substitui o visual lavanda com cartões iguais. A cor é chapada e ocupa áreas inteiras da página.

**Key Characteristics:**
- Áreas de cor de ponta a ponta, sem sombra
- Títulos grandes e pesados, alinhados à esquerda
- Cor com função: laranja é livre, rosa é ocupado, amarelo é grátis
- Um só movimento próprio: o objeto que cai na cadeira

## Colors

Verde institucional e cadeiras de cor viva, sobre uma parede quase branca.

### Primary
- **Tinta a Óleo** (#0c6a50): a barra da parede, a seção de sigilo e o hover do botão principal.
- **Tinta Clara** (#cfe6dc): texto corrido sobre a barra verde.

### Secondary
- **Laranja Livre** (#f2552c): cadeira livre, horário escolhido no link e a porta.
- **Rosa Ocupada** (#f6a3bb): cadeira ocupada, sessão marcada e o plano Pro.
- **Amarelo Grátis** (#f8c42e): plano Grátis, confirmação da lista de espera e o chapéu de quem marcou.
- **Azul Objeto** (#2459c9): só nos objetos deixados nas cadeiras.

### Neutral
- **Verde-Tinta** (#10302a): texto, contornos, botão principal e pernas das cadeiras.
- **Verde-Tinta Suave** (#3b554d): texto de apoio sobre parede e piso.
- **Parede** (#f4f8f5): fundo da página.
- **Piso** (#d3ddd6) e **Piso Fundo** (#b9c7be): chão das cenas, seção do passo a passo, rodapé e hover do dia.
- **Erro** (#9c1c15) e **Borda de Erro** (#b3261e): só na validação de formulário.

### Named Rules
**The Cadeira Rule.** Laranja quer dizer livre e rosa quer dizer ocupado. A mesma leitura vale em cadeiras, agenda e link.
**The Ink On Color Rule.** Sobre laranja, rosa e amarelo o texto é sempre #10302a. Sobre laranja, só em tamanho grande e negrito.

## Typography

**Display Font:** Gabarito (com Hanken Grotesk de reserva)
**Body Font:** Hanken Grotesk

Gabarito é brasileira, geométrica e amigável, com peso para letreiro. Hanken Grotesk fica neutra ao lado dela.

### Hierarchy
- **Display** (800, clamp(2.75rem, 6.1vw, 5.5rem), 0.96): título da página, uma frase por linha.
- **Headline** (800, 38px no celular, 56px no tablet, 64px no computador, 1.02): título de seção.
- **Price** (800, clamp(6rem, 15vw, 13rem), 0.9): só o preço do plano Grátis; o Pro usa clamp(4.5rem, 8vw, 7rem).
- **Title** (700, 28px, 36px no computador, 1.1): passo do percurso.
- **Subtitle** (700, 20px a 24px): item de lista e pergunta.
- **Body** (400, 18px, 1.625): texto corrido, até 65ch.
- **Note** (400, 15px): aviso de formulário. É o menor tamanho.

### Named Rules
**The Sentence Case Rule.** Títulos, botões e rótulos usam maiúscula só no começo da frase. Não há rótulo pequeno acima de título.
**The Tabular Rule.** Preços e horários em coluna usam algarismos tabulares.

## Layout

Conteúdo em até 1440px, com margem de 20px no celular e 56px a partir de 640px. As cores passam desse limite e vão até as bordas da tela. Seções têm 80px de respiro vertical, 128px a partir de 1024px.

A classe `.sala` desenha parede, barra e piso medidos pela largura da cadeira (`--cadeira`); `--barra` diz a que altura a tinta começa. No celular a fileira de cadeiras rola na horizontal e mostra parte da terceira cadeira. Quebras: 640px, 768px e 1024px.

## Elevation & Depth

Não há sombras. A profundidade vem da cena: parede, barra e piso, com a cadeira cruzando as faixas. A única sombra desenhada é a faixa a 20% no vinco do assento.

## Shapes

Controles têm cantos de 10px e painéis de produto, de 16px. Contornos e divisórias têm 2px em #10302a. As formas ilustradas são chapadas, com traço apenas em pernas, alças e hastes.

## Components

### Buttons
Firmes e escuros. Fundo #10302a, texto branco em negrito de 18px, 56px de altura, cantos de 10px. No hover vira #0c6a50; enviando, 70% de opacidade e o texto diz o que está acontecendo. O foco é um anel duplo, branco por dentro e escuro por fora, visível em qualquer fundo.

### Sala de espera (componente-assinatura)
Seis cadeiras por dia. A livre é um botão inteiro, com "Marcar" no piso; ao tocar, fica rosa, recebe o chapéu amarelo e o botão passa a "Marcado". Tocar de novo desfaz. A frase abaixo anuncia o resultado para leitores de tela.

### Inputs
Fundo branco, contorno de 2px em #10302a, 56px de altura. No erro, contorno #b3261e e a nota abaixo troca pela instrução em #9c1c15, com o foco de volta no campo. No sucesso, o formulário dá lugar a um aviso amarelo.

### Painéis de produto
Brancos, sem contorno, cantos de 16px, usados só no passo a passo. Conteúdo de prontuário aparece coberto por tarjas.

### Navigation
Links em negrito de 17px, sublinhados no hover. No celular, menu que abre sob o cabeçalho com itens de 52px.

### Perguntas
Acordeão sem caixa, com divisórias de 2px e perguntas em Gabarito.

## Do's and Don'ts

### Do:
- **Do** mostrar ocupação com um objeto (bolsa, livros, mochila, guarda-chuva), nunca com uma pessoa.
- **Do** levar as áreas de cor até as bordas da tela.
- **Do** animar o objeto que chega na cadeira (460ms) e desligar isso com movimento reduzido.
- **Do** marcar dados de demonstração como exemplo.

### Don't:
- **Don't** usar sombra ou degradê suave; o degradê da `.sala` só desenha faixas de borda seca.
- **Don't** usar laranja para algo que não esteja livre ou disponível, exceto a porta da seção de sigilo.
- **Don't** repetir cartões iguais de ícone, título e texto.
- **Don't** publicar depoimento, número ou pessoa inventados.
