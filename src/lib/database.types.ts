// Tipos gerados a partir do banco (Supabase). Gere de novo quando mudar uma tabela.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Rel<Name extends string, Cols extends string[], Ref extends string, RefCols extends string[]> = {
  foreignKeyName: Name;
  columns: Cols;
  isOneToOne: false;
  referencedRelation: Ref;
  referencedColumns: RefCols;
};
type ParaProf<T extends string> = Rel<`${T}_profissional_id_fkey`, ["profissional_id"], "profissionais", ["id"]>;
type ParaPac<T extends string> = Rel<
  `${T}_paciente_id_profissional_id_fkey`,
  ["paciente_id", "profissional_id"],
  "pacientes",
  ["id", "profissional_id"]
>;
type ParaSessao<T extends string> = Rel<
  `${T}_sessao_id_profissional_id_fkey`,
  ["sessao_id", "profissional_id"],
  "sessoes",
  ["id", "profissional_id"]
>;

type Table<Row, Insert, R extends unknown[] = []> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: R;
};

export type Disponibilidade = {
  dia_semana: number;
  fim: string;
  id: number;
  inicio: string;
  profissional_id: string;
};

export type Paciente = {
  ativo: boolean;
  atualizado_em: string;
  contato_emergencia: string | null;
  criado_em: string;
  email: string | null;
  id: string;
  nascimento: string | null;
  nome: string;
  observacoes: string | null;
  origem: string;
  profissional_id: string;
  telefone: string | null;
  valor_sessao: number | null;
};

export type Pagamento = {
  criado_em: string;
  descricao: string | null;
  forma: string | null;
  id: string;
  paciente_id: string;
  pago_em: string | null;
  profissional_id: string;
  sessao_id: string | null;
  status: string;
  valor: number;
  vencimento: string;
};

export type Profissional = {
  antecedencia_horas: number;
  apresentacao: string | null;
  criado_em: string;
  crp: string | null;
  duracao_min: number;
  fuso: string;
  id: string;
  intervalo_min: number;
  janela_dias: number;
  link_ativo: boolean;
  modalidades: string;
  chave_pix: string | null;
  nome: string;
  novidades_vistas_em: string;
  slug: string;
  valor_padrao: number | null;
};

export type Registro = {
  atualizado_em: string;
  conteudo: string;
  criado_em: string;
  data: string;
  id: string;
  paciente_id: string;
  profissional_id: string;
  sessao_id: string | null;
};

export type Sessao = {
  cancelada_pelo_paciente_em: string | null;
  criado_em: string;
  fim: string;
  id: string;
  inicio: string;
  link_token: string;
  modalidade: string;
  origem: string;
  paciente_id: string;
  profissional_id: string;
  remarcada_pelo_paciente_em: string | null;
  status: string;
  valor: number | null;
};

export type Bloqueio = {
  criado_em: string;
  fim: string;
  id: string;
  inicio: string;
  motivo: string | null;
  profissional_id: string;
};

export type VersaoRegistro = {
  conteudo: string;
  data: string;
  id: number;
  profissional_id: string;
  registro_id: string;
  substituida_em: string;
};

export type Rascunho = {
  atualizado_em: string;
  chave: string;
  conteudo: string;
  profissional_id: string;
};

export type Assinatura = {
  atualizado_em: string;
  origem: string;
  pro_ate: string;
  profissional_id: string;
  teste_em: string | null;
  valor: number | null;
};

export type ModeloDocumento = {
  atualizado_em: string;
  base: string | null;
  corpo: string;
  criado_em: string;
  id: string;
  profissional_id: string;
  titulo: string;
};

export type Documento = {
  assinante_crp: string | null;
  assinante_nome: string;
  cancelado_em: string | null;
  corpo: string;
  criado_em: string;
  emitido_em: string;
  id: string;
  paciente_id: string;
  profissional_id: string;
  sessao_id: string | null;
  titulo: string;
};

export type ModeloFormulario = {
  atualizado_em: string;
  base: string | null;
  criado_em: string;
  id: string;
  introducao: string | null;
  perguntas: Json;
  profissional_id: string;
  titulo: string;
};

export type FormularioEnviado = {
  cancelado_em: string | null;
  criado_em: string;
  expira_em: string;
  id: string;
  introducao: string | null;
  paciente_id: string;
  perguntas: Json;
  profissional_id: string;
  respondido_em: string | null;
  respostas: Json | null;
  titulo: string;
  token: string;
};

type Opt<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.2" };
  public: {
    Tables: {
      assinaturas: Table<Assinatura, Opt<Assinatura, "atualizado_em" | "teste_em" | "valor">, [ParaProf<"assinaturas">]>;
      documentos: Table<
        Documento,
        Opt<Documento, Exclude<keyof Documento, "assinante_nome" | "corpo" | "paciente_id" | "titulo">>,
        [ParaPac<"documentos">, ParaProf<"documentos">, ParaSessao<"documentos">]
      >;
      formularios: Table<
        FormularioEnviado,
        Opt<FormularioEnviado, Exclude<keyof FormularioEnviado, "paciente_id" | "perguntas" | "titulo">>,
        [ParaPac<"formularios">, ParaProf<"formularios">]
      >;
      modelos_documento: Table<
        ModeloDocumento,
        Opt<ModeloDocumento, Exclude<keyof ModeloDocumento, "corpo" | "titulo">>,
        [ParaProf<"modelos_documento">]
      >;
      modelos_formulario: Table<
        ModeloFormulario,
        Opt<ModeloFormulario, Exclude<keyof ModeloFormulario, "perguntas" | "titulo">>,
        [ParaProf<"modelos_formulario">]
      >;
      assinatura_eventos: Table<
        { criado_em: string; id: number; pro_ate: string | null; profissional_id: string; tipo: string; valor: number | null },
        { pro_ate?: string | null; profissional_id: string; tipo: string; valor?: number | null },
        [ParaProf<"assinatura_eventos">]
      >;
      bloqueios: Table<
        Bloqueio,
        Opt<Bloqueio, Exclude<keyof Bloqueio, "fim" | "inicio">>,
        [ParaProf<"bloqueios">]
      >;
      interesses_pro: Table<
        { criado_em: string; profissional_id: string },
        { criado_em?: string; profissional_id?: string },
        [ParaProf<"interesses_pro">]
      >;
      rascunhos: Table<
        Rascunho,
        Opt<Rascunho, "atualizado_em" | "profissional_id">,
        [ParaProf<"rascunhos">]
      >;
      registros_versoes: Table<VersaoRegistro, Omit<VersaoRegistro, "id">, [ParaProf<"registros_versoes">]>;
      disponibilidade: Table<
        Disponibilidade,
        Opt<Omit<Disponibilidade, "id">, "profissional_id">,
        [ParaProf<"disponibilidade">]
      >;
      feedbacks: Table<
        { criado_em: string; id: number; mensagem: string; pagina: string | null; profissional_id: string; tipo: string },
        { mensagem: string; pagina?: string | null; tipo: string },
        [ParaProf<"feedbacks">]
      >;
      lista_de_espera: Table<{ criado_em: string; email: string; id: number }, { email: string; criado_em?: string }>;
      pacientes: Table<
        Paciente,
        Opt<Paciente, Exclude<keyof Paciente, "nome">>,
        [ParaProf<"pacientes">]
      >;
      pagamentos: Table<
        Pagamento,
        Opt<Pagamento, Exclude<keyof Pagamento, "paciente_id" | "valor">>,
        [ParaPac<"pagamentos">, ParaProf<"pagamentos">, ParaSessao<"pagamentos">]
      >;
      profissionais: Table<Profissional, Opt<Profissional, Exclude<keyof Profissional, "id" | "slug">>>;
      registros: Table<
        Registro,
        Opt<Registro, Exclude<keyof Registro, "conteudo" | "paciente_id">>,
        [ParaPac<"registros">, ParaProf<"registros">, ParaSessao<"registros">]
      >;
      sessoes: Table<
        Sessao,
        Opt<Sessao, Exclude<keyof Sessao, "fim" | "inicio" | "paciente_id">>,
        [ParaPac<"sessoes">, ParaProf<"sessoes">]
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      agenda_publica: { Args: { p_slug: string }; Returns: Json };
      agendar_publico: {
        Args: {
          p_email: string;
          p_inicio: string;
          p_modalidade: string;
          p_nome: string;
          p_slug: string;
          p_telefone: string;
        };
        Returns: Json;
      };
      alterar_sessao: {
        Args: { p_fim: string; p_id: string; p_inicio: string; p_modalidade: string; p_valor: number | null };
        Returns: Json;
      };
      cancelar_sessao_publica: { Args: { p_token: string }; Returns: Json };
      criar_sessoes: {
        Args: {
          p_duracao: number;
          p_inicios: string[];
          p_modalidade: string;
          p_novo_nome: string | null;
          p_paciente: string | null;
          p_valor: number | null;
        };
        Returns: Json;
      };
      mudar_status_sessao: { Args: { p_id: string; p_status: string }; Returns: Json };
      remarcar_sessao_publica: { Args: { p_inicio: string; p_token: string }; Returns: Json };
      sessao_publica: { Args: { p_token: string }; Returns: Json };
      formulario_publico: { Args: { p_token: string }; Returns: Json };
      iniciar_teste: { Args: Record<PropertyKey, never>; Returns: boolean };
      responder_formulario: { Args: { p_aceite: boolean; p_respostas: Json; p_token: string }; Returns: Json };
      tem_pro: { Args: Record<PropertyKey, never>; Returns: boolean };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
