// Prontuário completo de um paciente, em folha. Na impressão (ou "salvar em PDF") sai só a folha.
import { notFound } from "next/navigation";
import { Imprimir } from "@/components/app/imprimir";
import { Cabecalho, Vazio } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import type { Documento, FormularioEnviado, Paciente, Registro, Sessao } from "@/lib/database.types";
import { dataExtensa, dataNumerica, hoje, noFuso } from "@/lib/datas";
import { FalhaLeitura, lerTudo } from "@/lib/exportacao";
import { MODALIDADE, STATUS_SESSAO } from "@/lib/formato";
import { comoPerguntas, type Respostas } from "@/lib/formularios";

// Sem o nome do paciente: o título vira o nome do PDF e fica no histórico do navegador
export const metadata = { title: { absolute: "Prontuário" } };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type RegistroComSessao = Registro & { sessoes: { inicio: string } | null };

async function carregar(id: string) {
  const { supabase, id: dona } = await sessao();
  const filtro = { profissional_id: dona, paciente_id: id };
  try {
    const [[paciente], registros, sessoes, formularios, documentos] = await Promise.all([
      lerTudo<Paciente>(supabase, "pacientes", { profissional_id: dona, id }),
      lerTudo<RegistroComSessao>(supabase, "registros", filtro, { colunas: "id, data, conteudo, criado_em, sessoes(inicio)" }),
      lerTudo<Sessao>(supabase, "sessoes", filtro, { colunas: "id, inicio, fim, status, modalidade" }),
      lerTudo<FormularioEnviado>(supabase, "formularios", filtro, { colunas: "id, titulo, perguntas, respostas, respondido_em" }),
      lerTudo<Documento>(supabase, "documentos", filtro, {
        colunas: "id, titulo, corpo, assinante_nome, assinante_crp, emitido_em, cancelado_em, criado_em",
      }),
    ]);
    return {
      paciente,
      registros: registros.sort((a, b) => a.data.localeCompare(b.data) || Date.parse(a.criado_em) - Date.parse(b.criado_em)),
      sessoes: sessoes.sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio)),
      formularios: formularios
        .flatMap((f) => (f.respondido_em ? [{ ...f, respondido_em: f.respondido_em }] : []))
        .sort((a, b) => Date.parse(a.respondido_em) - Date.parse(b.respondido_em)),
      documentos: documentos.sort(
        (a, b) => a.emitido_em.localeCompare(b.emitido_em) || Date.parse(a.criado_em) - Date.parse(b.criado_em),
      ),
    };
  } catch (e) {
    console.error("prontuario.imprimir", e instanceof FalhaLeitura ? `${e.tabela} ${e.codigo}` : "inesperado");
    return null;
  }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const eu = await perfil();
  if (!UUID.test(id)) notFound();
  const dados = await carregar(id);
  const voltar = { href: `/app/pacientes/${id}`, rotulo: "Paciente" };

  if (!dados) {
    return (
      <div className="mx-auto max-w-3xl">
        <Cabecalho titulo="Prontuário" voltar={voltar} />
        <Vazio>
          Não foi possível ler o prontuário inteiro, então nada foi montado para imprimir. Os registros continuam guardados.
          Recarregue a página para tentar de novo.
        </Vazio>
      </div>
    );
  }

  const { paciente: p, registros, sessoes, formularios, documentos } = dados;
  if (!p) notFound();

  const cadastro = [
    ["Nascimento", p.nascimento && dataNumerica(p.nascimento)],
    ["Telefone", p.telefone],
    ["E-mail", p.email],
    ["Contato de emergência", p.contato_emergencia],
    ["Situação", p.ativo ? null : "Arquivado"],
    ["Observações", p.observacoes],
  ].filter(([, valor]) => valor);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="print:hidden">
        <Cabecalho
          titulo="Prontuário"
          voltar={{ ...voltar, rotulo: p.nome }}
          subtitulo="Confira a folha abaixo e escolha salvar em PDF na janela de impressão."
          acoes={<Imprimir />}
        />
        <p className="mb-6 text-[15px] text-ink-soft">
          É um documento sigiloso: guarde o PDF em lugar seguro. Cada registro sai na versão atual. As versões anteriores estão
          na cópia completa, em Ajustes, Seus dados.
        </p>
      </div>

      <article className="border border-linha bg-white px-5 py-8 sm:px-14 sm:py-16 print:border-0 print:p-0">
        <header className="border-b-2 border-ink pb-5">
          <h2 className="text-balance font-display text-2xl font-bold">Prontuário psicológico</h2>
          <p className="mt-2 break-words text-xl font-bold">{p.nome}</p>
          <p className="mt-3 break-words text-[15px]">
            {eu.nome}
            {eu.crp && `, CRP ${eu.crp}`}
          </p>
          <p className="text-[15px]">Emitido em {dataExtensa(hoje(eu.fuso))}</p>
        </header>

        {cadastro.length > 0 && (
          <Secao titulo="Cadastro">
            <dl className="space-y-3">
              {cadastro.map(([rotulo, valor]) => (
                <div key={rotulo} className="break-inside-avoid">
                  <dt className="font-bold">{rotulo}</dt>
                  <dd className="whitespace-pre-wrap break-words">{valor}</dd>
                </div>
              ))}
            </dl>
          </Secao>
        )}

        <Secao titulo="Registros">
          {registros.length ? (
            <ol className="space-y-6">
              {registros.map((r) => (
                <li key={r.id}>
                  <h4 className="break-after-avoid font-bold">
                    {dataExtensa(r.data)}
                    {r.sessoes && <span className="tabular font-normal"> · sessão das {noFuso(r.sessoes.inicio, eu.fuso).hora}</span>}
                  </h4>
                  <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">{r.conteudo}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p>Nenhum registro.</p>
          )}
        </Secao>

        {formularios.length > 0 && (
          <Secao titulo="Formulários respondidos">
            <div className="space-y-8">
              {formularios.map((f) => {
                const respostas = (f.respostas ?? {}) as Respostas;
                const quando = noFuso(f.respondido_em, eu.fuso);
                return (
                  <div key={f.id}>
                    <h4 className="break-after-avoid font-bold">
                      {f.titulo}
                      <span className="tabular font-normal"> · {dataNumerica(quando.data)}, às {quando.hora}</span>
                    </h4>
                    <dl className="mt-3 space-y-3">
                      {comoPerguntas(f.perguntas).map((q) => {
                        const r = respostas[q.id];
                        return (
                          <div key={q.id}>
                            <dt className="break-after-avoid font-semibold">{q.texto}</dt>
                            <dd className="whitespace-pre-wrap break-words">
                              {(Array.isArray(r) ? r.join(", ") : r) || "Sem resposta"}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                );
              })}
            </div>
          </Secao>
        )}

        {documentos.length > 0 && (
          <Secao titulo="Documentos emitidos">
            <ol className="space-y-6">
              {documentos.map((d) => (
                <li key={d.id}>
                  <h4 className="break-after-avoid font-bold">
                    {d.titulo}
                    <span className="tabular font-normal">
                      {" "}
                      · {dataNumerica(d.emitido_em)}
                      {d.cancelado_em && " · cancelado, sem validade"}
                    </span>
                  </h4>
                  <p className="mt-1 whitespace-pre-wrap break-words">{d.corpo}</p>
                  <p className="mt-1 text-[15px]">
                    {d.assinante_nome}
                    {d.assinante_crp && `, CRP ${d.assinante_crp}`}
                  </p>
                </li>
              ))}
            </ol>
          </Secao>
        )}

        {sessoes.length > 0 && (
          <Secao titulo="Sessões">
            <ul className="space-y-1">
              {sessoes.map((s) => {
                const l = noFuso(s.inicio, eu.fuso);
                return (
                  <li key={s.id} className="tabular break-inside-avoid">
                    {dataNumerica(l.data)}, das {l.hora} às {noFuso(s.fim, eu.fuso).hora} · {STATUS_SESSAO[s.status]} ·{" "}
                    {MODALIDADE[s.modalidade]}
                  </li>
                );
              })}
            </ul>
          </Secao>
        )}
      </article>
    </div>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h3 className="mb-3 break-after-avoid border-b border-linha pb-1 font-display text-xl font-bold">{titulo}</h3>
      {children}
    </section>
  );
}
