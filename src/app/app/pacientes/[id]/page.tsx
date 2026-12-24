import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, MessageCircle, Pencil, Phone, Plus } from "lucide-react";
import { arquivarPaciente } from "@/actions/pacientes";
import { salvarRegistro } from "@/actions/prontuario";
import { Enviar, Formulario } from "@/components/app/formulario";
import { ListaPagamentos } from "@/components/app/pagamentos";
import { Cabecalho, Campo, CampoTexto, Cartao, Selo, Vazio, botao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import { dataNumerica, diaCurto, diaLongo, hoje, noFuso } from "@/lib/datas";
import { STATUS_SESSAO, linkWhatsApp, maiuscula, reais } from "@/lib/formato";

export const metadata = { title: "Paciente" };

export default async function Page({ params }: PageProps<"/app/pacientes/[id]">) {
  const { supabase } = await sessao();
  const { id } = await params;
  const eu = await perfil();
  const agora = new Date().toISOString();

  const [{ data: p }, { data: proximas }, { data: passadas }, { data: registros }, { data: pagamentos }] =
    await Promise.all([
      supabase.from("pacientes").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("sessoes")
        .select("id, inicio, status, modalidade")
        .eq("paciente_id", id)
        .neq("status", "cancelada")
        .gte("inicio", agora)
        .order("inicio")
        .limit(8),
      supabase
        .from("sessoes")
        .select("id, inicio, status")
        .eq("paciente_id", id)
        .lt("inicio", agora)
        .order("inicio", { ascending: false })
        .limit(12),
      supabase
        .from("registros")
        .select("id, data, conteudo, sessao_id, sessoes(inicio)")
        .eq("paciente_id", id)
        .order("data", { ascending: false })
        .order("criado_em", { ascending: false }),
      supabase
        .from("pagamentos")
        .select("id, valor, status, vencimento, pago_em, forma, descricao, sessao_id, pacientes(nome)")
        .eq("paciente_id", id)
        .order("vencimento", { ascending: false })
        .limit(50),
    ]);
  if (!p) notFound();

  const whatsapp = linkWhatsApp(p.telefone);
  const pendente = (pagamentos ?? []).filter((x) => x.status === "pendente").reduce((s, x) => s + Number(x.valor), 0);

  return (
    <>
      <Cabecalho
        titulo={p.nome}
        voltar={{ href: "/app/pacientes", rotulo: "Pacientes" }}
        subtitulo={
          <span className="flex flex-wrap items-center gap-2">
            {!p.ativo && <Selo tipo="arquivada">Arquivado</Selo>}
            {p.origem === "link" && <Selo tipo="link">Chegou pelo link</Selo>}
            {p.valor_sessao != null && <span className="tabular">Sessão {reais(p.valor_sessao)}</span>}
          </span>
        }
        acoes={
          <>
            <Link href={`/app/sessoes/nova?paciente=${p.id}`} className={botao.primario}>
              <Plus aria-hidden className="size-5" /> Agendar
            </Link>
            <Link href={`/app/pacientes/${p.id}/editar`} className={botao.secundario}>
              <Pencil aria-hidden className="size-[18px]" /> Editar
            </Link>
          </>
        }
      />

      {/* No celular e no tablet o prontuário vem logo depois do contato; no computador fica na coluna da direita */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:items-start">
        <Cartao titulo="Contato">
          {p.telefone || p.email ? (
            <ul className="space-y-1">
              {p.telefone && (
                <li className="flex flex-wrap gap-2">
                  <a href={`tel:${p.telefone.replace(/[^\d+]/g, "")}`} className={`${botao.secundario} tabular min-h-11 px-3.5`}>
                    <Phone aria-hidden className="size-[18px]" /> {p.telefone}
                  </a>
                  {whatsapp && (
                    <a href={whatsapp} target="_blank" rel="noreferrer" className={`${botao.secundario} min-h-11 px-3.5`}>
                      <MessageCircle aria-hidden className="size-[18px]" /> WhatsApp
                    </a>
                  )}
                </li>
              )}
              {p.email && (
                <li className="pt-1">
                  <a href={`mailto:${p.email}`} className="inline-flex min-h-11 items-center gap-2 break-all font-semibold underline decoration-2">
                    <Mail aria-hidden className="size-[18px] shrink-0" /> {p.email}
                  </a>
                </li>
              )}
            </ul>
          ) : (
            <p className="text-ink-soft">Sem telefone nem e-mail.</p>
          )}
          <dl className="mt-4 space-y-3 border-t border-linha pt-4 text-[15px]">
            {p.nascimento && (
              <div>
                <dt className="font-semibold">Nascimento</dt>
                <dd className="tabular text-ink-soft">{dataNumerica(p.nascimento)}</dd>
              </div>
            )}
            {p.contato_emergencia && (
              <div>
                <dt className="font-semibold">Contato de emergência</dt>
                <dd className="text-ink-soft">{p.contato_emergencia}</dd>
              </div>
            )}
            {p.observacoes && (
              <div>
                <dt className="font-semibold">Observações</dt>
                <dd className="whitespace-pre-wrap text-ink-soft">{p.observacoes}</dd>
              </div>
            )}
            {!p.nascimento && !p.contato_emergencia && !p.observacoes && (
              <p className="text-ink-soft">
                <Link href={`/app/pacientes/${p.id}/editar`} className="font-semibold underline">
                  Completar o cadastro
                </Link>
              </p>
            )}
          </dl>
        </Cartao>

        <Cartao titulo="Prontuário" id="prontuario" className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Formulario
            acao={salvarRegistro.bind(null, p.id, null)}
            limparAoSalvar
            className="mb-5 space-y-3 rounded-controle bg-parede p-3 sm:p-4"
            aria-label="Novo registro"
          >
            <CampoTexto rotulo="Novo registro" name="conteudo" rows={4} maxLength={50000} />
            <div className="flex flex-wrap items-end gap-3">
              <Campo rotulo="Data" name="data" type="date" defaultValue={hoje(eu.fuso)} className="w-44" />
              <Enviar>Salvar registro</Enviar>
            </div>
          </Formulario>

          {registros?.length ? (
            <details className="group">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-controle border border-linha px-4 font-semibold hover:bg-parede">
                <span>
                  {registros.length} {registros.length === 1 ? "registro" : "registros"}
                </span>
                <span className="text-[15px] text-ink-soft group-open:hidden">Mostrar</span>
                <span className="hidden text-[15px] text-ink-soft group-open:inline">Esconder</span>
              </summary>
              <ol className="mt-4 space-y-5">
                {registros.map((r) => (
                  <li key={r.id} className="border-l-4 border-tinta-clara pl-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-bold">
                        {maiuscula(diaLongo(r.data))}
                        <span className="tabular font-normal text-ink-soft"> · {dataNumerica(r.data)}</span>
                      </h3>
                      <Link
                        href={`/app/pacientes/${p.id}/registros/${r.id}`}
                        className="inline-flex min-h-11 items-center text-[15px] font-semibold underline"
                      >
                        Editar
                      </Link>
                    </div>
                    {r.sessoes && (
                      <p className="tabular text-sm text-ink-soft">Sessão das {noFuso(r.sessoes.inicio, eu.fuso).hora}</p>
                    )}
                    <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">{r.conteudo}</p>
                  </li>
                ))}
              </ol>
            </details>
          ) : (
            <Vazio>Nenhum registro ainda. Escreva o primeiro acima ou direto na sessão, pela agenda.</Vazio>
          )}
          <p className="mt-4 text-sm text-ink-soft">
            O prontuário fica guardado mesmo se o paciente for arquivado, como pede o CFP.
          </p>
        </Cartao>

        <div className="space-y-4">
          <Cartao titulo="Sessões">
            <h3 className="mb-2 text-[15px] font-bold">Próximas</h3>
            {proximas?.length ? (
              <ListaSessoes sessoes={proximas} fuso={eu.fuso} />
            ) : (
              <p className="text-[15px] text-ink-soft">Nenhuma sessão marcada.</p>
            )}
            {!!passadas?.length && (
              <>
                <h3 className="mb-2 mt-5 text-[15px] font-bold">Anteriores</h3>
                <ListaSessoes sessoes={passadas} fuso={eu.fuso} />
              </>
            )}
          </Cartao>

          <Cartao
            titulo="Financeiro"
            acao={pendente > 0 && <span className="tabular font-bold">{reais(pendente)} pendente</span>}
          >
            {pagamentos?.length ? (
              <ListaPagamentos pagamentos={pagamentos} fuso={eu.fuso} semPaciente />
            ) : (
              <p className="text-[15px] text-ink-soft">
                Nenhuma cobrança. Ao marcar uma sessão como realizada, a cobrança aparece aqui.
              </p>
            )}
          </Cartao>
        </div>
      </div>

      <div className="mt-8 border-t border-linha pt-6">
        <Formulario acao={arquivarPaciente.bind(null, p.id, !p.ativo)}>
          <Enviar variante="secundario" enviando={p.ativo ? "Arquivando…" : "Reativando…"}>
            {p.ativo ? "Arquivar paciente" : "Reativar paciente"}
          </Enviar>
          <p className="mt-2 text-sm text-ink-soft">
            {p.ativo
              ? "Arquivar tira o paciente da lista, sem apagar o prontuário nem as sessões."
              : "Reativar devolve o paciente à lista."}
          </p>
        </Formulario>
      </div>
    </>
  );
}

function ListaSessoes({ sessoes, fuso }: { sessoes: { id: string; inicio: string; status: string }[]; fuso: string }) {
  return (
    <ul className="divide-y divide-linha">
      {sessoes.map((s) => {
        const l = noFuso(s.inicio, fuso);
        return (
          <li key={s.id}>
            <Link href={`/app/sessoes/${s.id}`} className="flex min-h-12 items-center gap-3 py-1.5 hover:text-tinta">
              <span className="tabular flex-1">
                {maiuscula(diaCurto(l.data))} · {l.hora}
              </span>
              <Selo tipo={s.status}>{STATUS_SESSAO[s.status]}</Selo>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
