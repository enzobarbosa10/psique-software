// Resposta padrão das ações de formulário
export type Estado = { erro?: string; ok?: string; vez?: number };

export const inicial: Estado = {};

export const falha = (erro: string): Estado => ({ erro, vez: Date.now() });
export const sucesso = (ok: string): Estado => ({ ok, vez: Date.now() });

export const ERRO_GERAL = "Não foi possível salvar agora. Confira sua conexão e tente de novo.";
