import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { cobrarSessao } from "@/actions/financeiro";
import { salvarRegistro } from "@/actions/prontuario";
import { alterarSessao, mudarStatus } from "@/actions/sessoes";
import { Enviar, Formulario } from "@/components/app/formulario";
import { ListaPagamentos } from "@/components/app/pagamentos";
import { Cabecalho, Campo, CampoEscolha, CampoTexto, Cartao, Selo, botao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import { diaLongo, noFuso } from "@/lib/datas";
import { MODALIDADE, STATUS_SESSAO, linkWhatsApp, maiuscula, reais, valorCampo } from "@/lib/formato";

export const metadata = { title: "Sessão" };

export default async function Page({ params, searchParams }: PageProps<"/app/sessoes/[id]">) {
  const { supabase } = await sessao();
  const eu = await perfil();
  const { id } = await params;
  const sp = await searchParams;

  const [{ data: s }, { data: registros }, { data: pagamentos }] = await Promise.all([
    supabase
      .from("sessoes")
      .select("id, inicio, fim, status, modalidade, valor, origem, paciente_id, pacientes(nome, telefone)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("registros").select("id, conteudo").eq("sessao_id", id).order("criado_em"),
    supabase
      .from("pagamentos")
      .select("id, valor, status, vencimento, pago_em, forma, descricao, sessao_id, pacientes(nome)")
      .eq("sessao_id", id),
  ]);
  if (!s) notFound();

  const ini = noFuso(s.inicio, eu.fuso);
  const fim = noFuso(s.fim, eu.fuso);
  const duracao = Math.round((new Date(s.fim).getTime() - new Date(s.inicio).getTime()) / 60_000);
  const nome = s.pacientes?.nome ?? "Paciente";
  const lembrete = linkWhatsApp(
    s.pacientes?.telefone,
    `Olá, ${nome.split(" ")[0]}! Lembrando da nossa sessão ${diaLongo(ini.data)}, às ${ini.hora}.`,
  );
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

      {/* No celular e no tablet a situação vem primeiro; no computador fica na coluna da direita */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:grid-rows-[auto_1fr] lg:items-start">
        <Cartao titulo="Situação" className="lg:col-start-2">
          <div className="grid gap-2 sm:auto-cols-fr sm:grid-flow-col lg:grid-flow-row">
            {s.status !== "realizada" && ativa && (
              <Formulario acao={mudarStatus.bind(null, s.id, "realizada")}>
                <Enviar className="w-full">Marcar como realizada</Enviar>
              </Formulario>
            )}
            {s.status !== "faltou" && ativa && (
              <Formulario acao={mudarStatus.bind(null, s.id, "faltou")}>
                <Enviar variante="secundario" className="w-full">
                  Paciente faltou
                </Enviar>
              </Formulario>
            )}
            {s.status !== "agendada" && (
              <Formulario acao={mudarStatus.bind(null, s.id, "agendada")}>
                <Enviar variante="secundario" className="w-full">
                  {s.status === "cancelada" ? "Desfazer cancelamento" : "Voltar para agendada"}
                </Enviar>
              </Formulario>
            )}
            {ativa && (
              <Formulario acao={mudarStatus.bind(null, s.id, "cancelada")}>
                <Enviar variante="perigo" className="w-full" enviando="Cancelando…">
                  Cancelar sessão
                </Enviar>
              </Formulario>
            )}
          </div>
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
            <Formulario acao={salvarRegistro.bind(null, s.paciente_id, s.id)} limparAoSalvar className="space-y-3">
              <input type="hidden" name="data" value={ini.data} />
              <CampoTexto
                rotulo={registros?.length ? "Acrescentar ao prontuário" : "Evolução"}
                name="conteudo"
                rows={6}
                maxLength={50000}
                dica="Vai para o prontuário do paciente, com a data desta sessão."
              />
              <Enviar>Salvar no prontuário</Enviar>
            </Formulario>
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
