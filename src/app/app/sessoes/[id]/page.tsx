import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { cobrarSessao } from "@/actions/financeiro";
import { salvarRegistro } from "@/actions/prontuario";
import { alterarSessao, mudarStatus } from "@/actions/sessoes";
import { Enviar, Formulario } from "@/components/app/formulario";
import { EditorRegistro } from "@/components/app/editor-registro";
import { ListaDocumentos } from "@/components/app/documentos";
import { ListaPagamentos } from "@/components/app/pagamentos";
import { Cabecalho, Campo, CampoEscolha, Cartao, Selo, botao } from "@/components/app/ui";
import { SITE_URL } from "@/config/site";
import { perfil, sessao } from "@/lib/auth";
import { agoraMs, dataNumerica, diaLongo, noFuso } from "@/lib/datas";
import { MODALIDADE, STATUS_SESSAO, linkWhatsApp, maiuscula, reais, valorCampo } from "@/lib/formato";

export const metadata = { title: "Sessão" };

export default async function Page({ params, searchParams }: PageProps<"/app/sessoes/[id]">) {
  const { supabase } = await sessao();
  const eu = await perfil();
  const { id } = await params;
  const sp = await searchParams;

  const [
    { data: s, error: e1 },
    { data: registros, error: e2 },
    { data: pagamentos, error: e3 },
    { data: documentos, error: e4 },
  ] = await Promise.all([
    supabase
      .from("sessoes")
      .select(
        "id, inicio, fim, status, modalidade, valor, origem, paciente_id, link_token, cancelada_pelo_paciente_em, remarcada_pelo_paciente_em, pacientes(nome, telefone)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("registros").select("id, conteudo").eq("sessao_id", id).order("criado_em"),
    supabase
      .from("pagamentos")
      .select("id, valor, status, vencimento, pago_em, forma, descricao, sessao_id, pacientes(nome)")
      .eq("sessao_id", id),
    supabase
      .from("documentos")
      .select("id, titulo, emitido_em, cancelado_em")
      .eq("sessao_id", id)
      .order("criado_em", { ascending: false }),
  ]);
  // Endereço com id inválido é página inexistente; qualquer outro erro não pode parecer "sem registro" ou "sem cobrança"
  const erro = e1 ?? e2 ?? e3 ?? e4;
  if (erro && erro.code !== "22P02") {
    console.error("sessao.ler", erro.code);
    throw new Error("Não foi possível carregar a sessão.");
  }
  if (!s) notFound();

  const ini = noFuso(s.inicio, eu.fuso);
  const fim = noFuso(s.fim, eu.fuso);
  const duracao = Math.round((new Date(s.fim).getTime() - new Date(s.inicio).getTime()) / 60_000);
  const nome = s.pacientes?.nome ?? "Paciente";
  // O link só entra enquanto o paciente ainda pode mexer; remarcar depende do link de agendamento estar ligado
  const podeAlterar =
    s.status === "agendada" && new Date(s.inicio).getTime() > agoraMs() + eu.antecedencia_horas * 3_600_000;
  const linkSessao =
    podeAlterar
      ? ` Se precisar ${eu.link_ativo ? "cancelar ou remarcar" : "cancelar"}, use este link: ${SITE_URL}/sessao/${s.link_token}`
      : "";
  const lembrete = linkWhatsApp(
    s.pacientes?.telefone,
    `Olá, ${nome.split(" ")[0]}! Lembrando da nossa sessão ${diaLongo(ini.data)}, às ${ini.hora}.${linkSessao}`,
  );
  const quando = (d: string) => {
    const l = noFuso(d, eu.fuso);
    return `${dataNumerica(l.data)}, às ${l.hora}`;
  };
  const avisoPaciente =
    s.status === "cancelada"
      ? s.cancelada_pelo_paciente_em &&
        `O paciente cancelou pelo link em ${quando(s.cancelada_pelo_paciente_em)}. O horário ficou livre.`
      : s.remarcada_pelo_paciente_em &&
        `O paciente remarcou pelo link em ${quando(s.remarcada_pelo_paciente_em)}. O horário acima já é o novo.`;
  const criadas = Number(sp.criadas ?? 0);
  const conflitos = Number(sp.conflitos ?? 0);
  const ativa = s.status !== "cancelada";

  return (
    <>
      <Cabecalho
        titulo={
          <Link href={`/app/pacientes/${s.paciente_id}`} className="hover:underline">
            {nome}
          </Link>
        }
        voltar={{ href: `/app?semana=${ini.data}`, rotulo: "Agenda" }}
        subtitulo={
          <span className="flex flex-wrap items-center gap-2">
            <span className="tabular">
              {maiuscula(diaLongo(ini.data))}, {ini.hora} às {fim.hora}
            </span>
            <Selo tipo={s.status}>{STATUS_SESSAO[s.status]}</Selo>
            {s.origem === "link" && <Selo tipo="link">Marcada pelo link</Selo>}
          </span>
        }
      />

      {criadas > 1 || conflitos > 0 ? (
        <p role="status" className="mb-5 rounded-controle bg-tinta-clara px-4 py-3 font-semibold text-ink">
          {criadas} {criadas === 1 ? "sessão agendada" : "sessões agendadas"}.
          {conflitos > 0 &&
            ` ${conflitos} ${conflitos === 1 ? "semana ficou" : "semanas ficaram"} de fora porque o horário já estava ocupado.`}
        </p>
      ) : null}

      {avisoPaciente && (
        <p className="mb-5 rounded-controle bg-gratis px-4 py-3 font-semibold text-ink">{avisoPaciente}</p>
      )}

      {/* No celular e no tablet a situação vem primeiro; no computador fica na coluna da direita */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:grid-rows-[auto_1fr] lg:items-start">
        <Cartao titulo="Situação" className="lg:col-start-2">
          <Formulario acao={mudarStatus.bind(null, s.id)}>
            <div className="grid gap-2 sm:auto-cols-fr sm:grid-flow-col lg:grid-flow-row">
              {s.status !== "realizada" && ativa && (
                <Enviar name="status" value="realizada" className="w-full">
                  Marcar como realizada
                </Enviar>
              )}
              {s.status !== "faltou" && ativa && (
                <Enviar name="status" value="faltou" variante="secundario" className="w-full">
                  Paciente faltou
                </Enviar>
              )}
              {s.status !== "agendada" && (
                <Enviar name="status" value="agendada" variante="secundario" className="w-full">
                  {s.status === "cancelada" ? "Desfazer cancelamento" : "Voltar para agendada"}
                </Enviar>
              )}
              {ativa && (
                <Enviar name="status" value="cancelada" variante="perigo" className="w-full">
                  Cancelar sessão
                </Enviar>
              )}
            </div>
          </Formulario>
          {lembrete && ativa && (
            <a href={lembrete} target="_blank" rel="noreferrer" className={`${botao.discreto} mt-3 w-full`}>
              <MessageCircle aria-hidden className="size-[18px]" /> Mandar lembrete no WhatsApp
            </a>
          )}
        </Cartao>

        <div className="space-y-4 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <Cartao titulo="Registro da sessão">
            {registros?.map((r) => (
              <div key={r.id} className="mb-4 border-l-4 border-tinta-clara pl-4">
                <p className="whitespace-pre-wrap leading-relaxed">{r.conteudo}</p>
                <Link
                  href={`/app/pacientes/${s.paciente_id}/registros/${r.id}`}
                  className="mt-1 inline-flex min-h-11 items-center text-[15px] font-semibold underline"
                >
                  Editar registro
                </Link>
              </div>
            ))}
            <EditorRegistro
              chave={`sessao:${s.id}`}
              acao={salvarRegistro.bind(null, s.paciente_id, s.id)}
              data={ini.data}
              mostrarData={false}
              rotulo={registros?.length ? "Acrescentar ao prontuário" : "Evolução"}
              dica="Vai para o prontuário do paciente, com a data desta sessão."
              linhas={6}
              botaoSalvar="Salvar no prontuário"
            />
          </Cartao>

          <Cartao titulo="Pagamento">
            {pagamentos?.length ? (
              <ListaPagamentos pagamentos={pagamentos} fuso={eu.fuso} semPaciente semLinkSessao />
            ) : s.valor ? (
              <Formulario acao={cobrarSessao.bind(null, s.id)}>
                <p className="mb-3 text-ink-soft">
                  Sessão de <span className="tabular font-semibold text-ink">{reais(s.valor)}</span>, ainda sem cobrança.
                  Ela é criada sozinha quando você marca a sessão como realizada.
                </p>
                <Enviar variante="secundario">Gerar cobrança agora</Enviar>
              </Formulario>
            ) : (
              <p className="text-ink-soft">Sessão sem valor. Defina o valor abaixo, em “Alterar sessão”.</p>
            )}
          </Cartao>

          {(ativa || !!documentos?.length) && (
            <Cartao titulo="Documentos">
              {!!documentos?.length && <ListaDocumentos documentos={documentos} />}
              {ativa && (
                <div className={`flex flex-wrap gap-2 ${documentos?.length ? "mt-4" : ""}`}>
                  <Link href={`/app/documentos/novo?paciente=${s.paciente_id}&sessao=${s.id}&modelo=recibo`} className={botao.secundario}>
                    Recibo
                  </Link>
                  <Link href={`/app/documentos/novo?paciente=${s.paciente_id}&sessao=${s.id}&modelo=declaracao`} className={botao.secundario}>
                    Declaração de comparecimento
                  </Link>
                </div>
              )}
            </Cartao>
          )}
        </div>

        <Cartao titulo="Alterar sessão" className="lg:col-start-2">
          <Formulario acao={alterarSessao.bind(null, s.id)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-2">
              <Campo rotulo="Data" name="data" type="date" required defaultValue={ini.data} />
              <Campo rotulo="Horário" name="hora" type="time" required defaultValue={ini.hora} step={300} />
              <Campo rotulo="Duração (min)" name="duracao" type="number" inputMode="numeric" min={15} max={240} defaultValue={duracao} />
              <CampoEscolha rotulo="Modalidade" name="modalidade" defaultValue={s.modalidade}>
                {Object.entries(MODALIDADE).map(([v, r]) => (
                  <option key={v} value={v}>
                    {r}
                  </option>
                ))}
              </CampoEscolha>
            </div>
            <Campo rotulo="Valor (R$)" name="valor" inputMode="decimal" defaultValue={valorCampo(s.valor)} />
            <Enviar variante="secundario">Salvar alterações</Enviar>
          </Formulario>
        </Cartao>
      </div>
    </>
  );
}
