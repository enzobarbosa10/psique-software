import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, MessageCircle, Pencil, Phone, Plus, Printer } from "lucide-react";
import { arquivarPaciente } from "@/actions/pacientes";
import { salvarRegistro } from "@/actions/prontuario";
import { ListaDocumentos } from "@/components/app/documentos";
import { EditorRegistro } from "@/components/app/editor-registro";
import { Enviar, Formulario } from "@/components/app/formulario";
import { CartaoFormularios } from "@/components/app/formularios";
import { ListaPagamentos } from "@/components/app/pagamentos";
import { Cabecalho, Cartao, Selo, Vazio, botao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import { agoraMs, dataNumerica, diaCurto, diaLongo, hoje, noFuso } from "@/lib/datas";
import { STATUS_SESSAO, linkWhatsApp, maiuscula, reais } from "@/lib/formato";
import { MODELOS_FORM, situacao } from "@/lib/formularios";
import { plano } from "@/lib/pro";

export const metadata = { title: "Paciente" };

// Registros por página: cada um pode ter 50 mil caracteres
const POR_PAGINA = 10;

export default async function Page({ params, searchParams }: PageProps<"/app/pacientes/[id]">) {
  const { supabase } = await sessao();
  const { id } = await params;
  const { pagina: pedida } = await searchParams;
  const pagina = typeof pedida === "string" && /^[1-9]\d{0,4}$/.test(pedida) ? Number(pedida) : 1;
  const primeiro = (pagina - 1) * POR_PAGINA;
  const eu = await perfil();
  const agora = new Date().toISOString();

  const [
    { data: p, error: erroPaciente },
    { data: proximas, error: erroProximas },
    { data: passadas, error: erroPassadas },
    { data: registros, error: erroLeitura, count: totalRegistros },
    { data: pagamentos, error: erroPagamentos },
    { data: documentos, error: erroDocumentos },
    { data: formularios, error: erroFormularios },
    { data: modelosDela, error: erroModelos },
    { ativo: proAtivo },
  ] = await Promise.all([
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
      .select("id, data, conteudo, sessao_id, sessoes(inicio)", { count: "exact" })
      .eq("paciente_id", id)
      .order("data", { ascending: false })
      .order("criado_em", { ascending: false })
      .order("id")
      .range(primeiro, primeiro + POR_PAGINA - 1),
    supabase
      .from("pagamentos")
      .select("id, valor, status, vencimento, pago_em, forma, descricao, sessao_id, pacientes(nome)")
      .eq("paciente_id", id)
      .order("vencimento", { ascending: false })
      .limit(50),
    supabase
      .from("documentos")
      .select("id, titulo, emitido_em, cancelado_em")
      .eq("paciente_id", id)
      .order("criado_em", { ascending: false }),
    supabase
      .from("formularios")
      .select("id, titulo, token, criado_em, expira_em, respondido_em, cancelado_em")
      .eq("paciente_id", id)
      .order("criado_em", { ascending: false }),
    supabase.from("modelos_formulario").select("id, base, titulo").order("criado_em"),
    plano(),
  ]);
  // PGRST103: a página pedida passou do último registro
  const erroRegistros = erroLeitura?.code === "PGRST103" ? null : erroLeitura;
  const falhas = {
    paciente: erroPaciente,
    proximas: erroProximas,
    passadas: erroPassadas,
    registros: erroRegistros,
    pagamentos: erroPagamentos,
    documentos: erroDocumentos,
    formularios: erroFormularios,
    modelos: erroModelos,
  };
  if (erroPaciente?.code === "22P02") notFound(); // código malformado no endereço
  for (const [consulta, erro] of Object.entries(falhas)) if (erro) console.error("ficha", consulta, erro.code);
  if (erroPaciente) {
    return (
      <>
        <Cabecalho titulo="Paciente" voltar={{ href: "/app/pacientes", rotulo: "Pacientes" }} />
        <Falhou>Não foi possível abrir a ficha agora. Nada foi perdido.</Falhou>
      </>
    );
  }
  if (!p) notFound();

  const total = totalRegistros ?? 0;
  const agoraEmMs = agoraMs();
  const modelosFormulario = [
    ...Object.entries(MODELOS_FORM).map(([chave, m]) => ({
      chave,
      titulo: modelosDela?.find((d) => d.base === chave)?.titulo ?? m.titulo,
    })),
    ...(modelosDela ?? []).filter((d) => !d.base).map((d) => ({ chave: d.id, titulo: d.titulo })),
  ];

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

        <div className="space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Cartao
            titulo="Prontuário"
            id="prontuario"
            acao={
              <Link
                href={`/app/pacientes/${p.id}/imprimir`}
                className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold underline"
              >
                <Printer aria-hidden className="size-[18px]" /> Imprimir prontuário
              </Link>
            }
          >
            <EditorRegistro
              chave={`paciente:${p.id}`}
              acao={salvarRegistro.bind(null, p.id, null)}
              data={hoje(eu.fuso)}
              rotulo="Novo registro"
              className="mb-5 rounded-controle bg-parede p-3 sm:p-4"
            />

            {erroRegistros ? (
              <Falhou>Não foi possível carregar os registros. Eles continuam guardados.</Falhou>
            ) : registros?.length ? (
              <details id="registros" className="group scroll-mt-20" open={pedida !== undefined}>
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-controle border border-linha px-4 font-semibold hover:bg-parede">
                  <span>
                    {total > POR_PAGINA
                      ? `Registros ${primeiro + 1} a ${primeiro + registros.length} de ${total}`
                      : `${total} ${total === 1 ? "registro" : "registros"}`}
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
                      <p className="mt-1.5 whitespace-pre-wrap break-words leading-relaxed">{r.conteudo}</p>
                    </li>
                  ))}
                </ol>
                {total > POR_PAGINA && (
                  <nav aria-label="Páginas do prontuário" className="mt-5 flex flex-wrap gap-2">
                    {primeiro + registros.length < total && (
                      <Link href={`/app/pacientes/${p.id}?pagina=${pagina + 1}#registros`} className={botao.secundario}>
                        Ver mais antigos
                      </Link>
                    )}
                    {pagina > 1 && (
                      <Link href={`/app/pacientes/${p.id}?pagina=${pagina - 1}#registros`} className={botao.secundario}>
                        Ver mais recentes
                      </Link>
                    )}
                  </nav>
                )}
              </details>
            ) : pagina > 1 ? (
              <Vazio
                acao={
                  <Link href={`/app/pacientes/${p.id}?pagina=1#registros`} className={botao.secundario}>
                    Ver os mais recentes
                  </Link>
                }
              >
                Não há registros tão antigos.
              </Vazio>
            ) : (
              <Vazio>Nenhum registro ainda. Escreva o primeiro acima ou direto na sessão, pela agenda.</Vazio>
            )}
            <p className="mt-4 text-sm text-ink-soft">
              O prontuário fica guardado mesmo se o paciente for arquivado, como pede o CFP.
            </p>
          </Cartao>

          {erroFormularios || erroModelos ? (
            <Cartao titulo="Formulários">
              <Falhou>Não foi possível carregar os formulários.</Falhou>
            </Cartao>
          ) : (
            <CartaoFormularios
              paciente={p}
              formularios={(formularios ?? []).map((f) => ({ ...f, situacao: situacao(f, agoraEmMs) }))}
              modelos={modelosFormulario}
              proAtivo={proAtivo}
              fuso={eu.fuso}
            />
          )}
        </div>

        <div className="space-y-4">
          <Cartao titulo="Sessões">
            <h3 className="mb-2 text-[15px] font-bold">Próximas</h3>
            {erroProximas ? (
              <Falhou>Não foi possível carregar as próximas sessões.</Falhou>
            ) : proximas?.length ? (
              <ListaSessoes sessoes={proximas} fuso={eu.fuso} />
            ) : (
              <p className="text-[15px] text-ink-soft">Nenhuma sessão marcada.</p>
            )}
            {erroPassadas && (
              <div className="mt-5">
                <Falhou>Não foi possível carregar as sessões anteriores.</Falhou>
              </div>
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
            {erroPagamentos ? (
              <Falhou>Não foi possível carregar as cobranças.</Falhou>
            ) : pagamentos?.length ? (
              <ListaPagamentos pagamentos={pagamentos} fuso={eu.fuso} semPaciente />
            ) : (
              <p className="text-[15px] text-ink-soft">
                Nenhuma cobrança. Ao marcar uma sessão como realizada, a cobrança aparece aqui.
              </p>
            )}
          </Cartao>

          <Cartao titulo="Documentos">
            {erroDocumentos && <Falhou>Não foi possível carregar os documentos.</Falhou>}
            {!!documentos?.length && <ListaDocumentos documentos={documentos} />}
            <Link
              href={`/app/documentos/novo?paciente=${p.id}`}
              className={`${botao.secundario} ${documentos?.length || erroDocumentos ? "mt-4" : ""}`}
            >
              <Plus aria-hidden className="size-5" /> Recibo ou declaração
            </Link>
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

// Falha de leitura nunca aparece como lista vazia
function Falhou({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-controle bg-[#fde8e6] px-3 py-2 text-[15px] font-semibold text-[#8c1d15]">
      {children} Recarregue a página para tentar de novo.
    </p>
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
