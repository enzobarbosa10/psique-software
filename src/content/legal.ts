// Dados que só o dono da Soleira tem. Preencha aqui e as páginas /privacidade e /termos acompanham.
// Enquanto algum estiver vazio, ou faltar a revisão, as duas mostram o aviso de versão preliminar.
export const LEGAL = {
  // Pessoa ou empresa responsável pelo serviço
  responsavel: "",
  // CPF ou CNPJ do responsável
  documento: "",
  // E-mail para pedidos sobre dados e sobre o serviço
  email: "",
  // Encarregado pelos dados (LGPD, art. 41): nome e contato
  encarregado: "",
  // Por quanto tempo algo fica guardado depois de encerrar a conta. Complete a frase "Prazo de guarda: ..."
  prazoGuarda: "",
  // Mude para true só depois que um advogado revisar os dois textos
  revisadoPorAdvogado: false,
};

// Data da última mudança nos textos
export const ATUALIZADO_EM = "24 de dezembro de 2026";

export const PRELIMINAR = Object.values(LEGAL).some((v) => !v);
