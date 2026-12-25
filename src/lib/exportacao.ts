// Monta os arquivos que a psicóloga baixa em /app/dados. Ou o arquivo sai inteiro, ou lança FalhaLeitura.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Pagamento, Paciente, Sessao } from "@/lib/database.types";
import { csv } from "@/lib/csv";
import { dataNumerica, hoje, noFuso } from "@/lib/datas";
import { FORMAS, MODALIDADE, STATUS_SESSAO, maiuscula, telefoneLegivel, valorCampo } from "@/lib/formato";

type Banco = SupabaseClient<Database>;
type Linha = Record<string, unknown>;

export class FalhaLeitura extends Error {
  tabela: string;
  codigo: string;
  constructor(tabela: string, codigo = "incompleta") {
    super(`Leitura incompleta de ${tabela}`);
    this.tabela = tabela;
    this.codigo = codigo;
  }
}

// O Supabase devolve no máximo 1.000 linhas por consulta. Cada página começa depois da última chave lida
// (não por posição), então linha criada ou apagada no meio da leitura não faz outra ser pulada ou repetida.
export async function lerTudo<T extends object = Linha>(
  supabase: Banco,
  tabela: string,
  filtro: Record<string, string>,
  { colunas = "*", chave = "id" }: { colunas?: string; chave?: string } = {},
): Promise<T[]> {
  const db = supabase as unknown as SupabaseClient;
  const linhas: Linha[] = [];
  for (;;) {
    let consulta = db.from(tabela).select(colunas, { count: "exact" }).match(filtro).order(chave).limit(1000);
    if (linhas.length) consulta = consulta.gt(chave, linhas[linhas.length - 1][chave]);
    const { data, error, count } = await consulta;
    // count é o que ainda faltava ler, contando esta página
    if (error || !data || count == null || (count > 0 && !data.length)) throw new FalhaLeitura(tabela, error?.code);
    linhas.push(...(data as unknown as Linha[]));
    if (data.length >= count) return linhas as T[];
  }
}

// ---------- Planilhas ----------

const dia = (data: string | null) => (data ? dataNumerica(data) : "");
const diaHora = (quando: string | null | undefined, fuso: string) => {
  if (!quando) return "";
  const l = noFuso(quando, fuso);
  return `${dataNumerica(l.data)} ${l.hora}`;
};
const origem = (o: string) => (o === "link" ? "Link de agendamento" : "Cadastro manual");
const compara = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

async function pacientes(supabase: Banco, id: string, fuso: string) {
  const linhas = await lerTudo<Paciente>(supabase, "pacientes", { profissional_id: id });
  return csv(
    ["Nome", "Telefone", "E-mail", "Nascimento", "Contato de emergência", "Valor da sessão", "Observações", "Situação", "Origem", "Cadastro em"],
    linhas
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
      .map((p) => [
        p.nome,
        telefoneLegivel(p.telefone),
        p.email,
        dia(p.nascimento),
        p.contato_emergencia,
        valorCampo(p.valor_sessao),
        p.observacoes,
        p.ativo ? "Ativo" : "Arquivado",
        origem(p.origem),
        diaHora(p.criado_em, fuso),
      ]),
  );
}

async function sessoes(supabase: Banco, id: string, fuso: string) {
  const linhas = await lerTudo<Sessao & { pacientes: { nome: string } | null }>(
    supabase,
    "sessoes",
    { profissional_id: id },
    { colunas: "*, pacientes(nome)" },
  );
  return csv(
    ["Data", "Início", "Fim", "Paciente", "Status", "Modalidade", "Valor", "Origem", "Cancelada pelo paciente em", "Remarcada pelo paciente em"],
    linhas
      .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))
      .map((s) => {
        const inicio = noFuso(s.inicio, fuso);
        return [
          dataNumerica(inicio.data),
          inicio.hora,
          noFuso(s.fim, fuso).hora,
          s.pacientes?.nome,
          STATUS_SESSAO[s.status] ?? s.status,
          MODALIDADE[s.modalidade] ?? s.modalidade,
          valorCampo(s.valor),
          origem(s.origem),
          diaHora(s.cancelada_pelo_paciente_em, fuso),
          diaHora(s.remarcada_pelo_paciente_em, fuso),
        ];
      }),
  );
}

async function pagamentos(supabase: Banco, id: string, fuso: string) {
  const linhas = await lerTudo<Pagamento & { pacientes: { nome: string } | null; sessoes: { inicio: string } | null }>(
    supabase,
    "pagamentos",
    { profissional_id: id },
    { colunas: "*, pacientes(nome), sessoes(inicio)" },
  );
  return csv(
    ["Vencimento", "Paciente", "Descrição", "Valor", "Status", "Pago em", "Forma", "Sessão em"],
    linhas
      .sort((a, b) => compara(a.vencimento, b.vencimento) || compara(a.criado_em, b.criado_em))
      .map((p) => [
        dia(p.vencimento),
        p.pacientes?.nome,
        p.descricao,
        valorCampo(p.valor),
        maiuscula(p.status),
        dia(p.pago_em),
        p.forma && (FORMAS[p.forma] ?? p.forma),
        diaHora(p.sessoes?.inicio, fuso),
      ]),
  );
}

// ---------- Cópia completa ----------

// Tudo o que é dela, com a chave de paginação de cada tabela. Quem depende vem antes (versão, depois
// registro, depois paciente): o que for criado durante a leitura nunca aponta para algo que faltou.
// Feedbacks ficam de fora: a conta pode enviar, mas o banco não deixa ler de volta.
export const TABELAS: Record<string, string> = {
  registros_versoes: "id",
  registros: "id",
  rascunhos: "chave",
  documentos: "id",
  formularios: "id",
  pagamentos: "id",
  sessoes: "id",
  pacientes: "id",
  modelos_documento: "id",
  modelos_formulario: "id",
  bloqueios: "id",
  disponibilidade: "id",
  assinaturas: "profissional_id",
  assinatura_eventos: "id",
  interesses_pro: "profissional_id",
};

// Token abre link público, então não sai daqui. O resto é controle interno, igual em todas as linhas.
const interna = (coluna: string) =>
  /token/i.test(coluna) || coluna === "profissional_id" || coluna === "novidades_vistas_em";

export const semInternas = (linha: Linha) => Object.fromEntries(Object.entries(linha).filter(([c]) => !interna(c)));

async function completo(supabase: Banco, id: string, perfil: Linha) {
  const dados: Record<string, Linha[]> = {};
  for (const [tabela, chave] of Object.entries(TABELAS)) {
    dados[tabela] = (await lerTudo(supabase, tabela, { profissional_id: id }, { chave })).map(semInternas);
  }
  // Rascunho já salvo no prontuário deixa uma linha vazia, que não é texto dela
  dados.rascunhos = dados.rascunhos.filter((r) => r.conteudo);
  return JSON.stringify({ sistema: "Soleira", formato: 1, gerado_em: new Date().toISOString(), perfil: semInternas(perfil), ...dados }, null, 2);
}

// ---------- Arquivo pronto ----------

export const ARQUIVOS = ["pacientes", "sessoes", "pagamentos", "completo"] as const;
export type Arquivo = (typeof ARQUIVOS)[number];
export const ehArquivo = (s: string): s is Arquivo => (ARQUIVOS as readonly string[]).includes(s);

export async function gerarArquivo(supabase: Banco, id: string, arquivo: Arquivo) {
  const [perfil] = await lerTudo<Linha & { fuso: string }>(supabase, "profissionais", { id });
  if (!perfil) throw new FalhaLeitura("profissionais");
  const { fuso } = perfil;
  const nome = `soleira-${arquivo === "completo" ? "copia-completa" : arquivo}-${hoje(fuso)}`;
  if (arquivo === "completo") {
    return { nome: `${nome}.json`, tipo: "application/json; charset=utf-8", conteudo: await completo(supabase, id, perfil) };
  }
  const montar = { pacientes, sessoes, pagamentos }[arquivo];
  return { nome: `${nome}.csv`, tipo: "text/csv; charset=utf-8", conteudo: await montar(supabase, id, fuso) };
}
