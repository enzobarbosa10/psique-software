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
  nome: string;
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
  criado_em: string;
  fim: string;
  id: string;
  inicio: string;
  modalidade: string;
  origem: string;
  paciente_id: string;
  profissional_id: string;
  status: string;
  valor: number | null;
};

type Opt<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.2" };
  public: {
    Tables: {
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
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
