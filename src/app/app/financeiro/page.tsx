// Financeiro do mês: recebido, a receber, quem está devendo e as cobranças do mês.
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Cobrar } from "@/components/app/cobrar";
import { ListaPagamentos } from "@/components/app/pagamentos";
import { Cabecalho, Cartao, EmBreve, Vazio, botao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import { dataNumerica, hoje, mesAno } from "@/lib/datas";
import { maiuscula, reais } from "@/lib/formato";

export const metadata = { title: "Financeiro" };

function mesValido(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

function outroMes(mes: string, n: number) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export default async function Page({ searchParams }: PageProps<"/app/financeiro">) {
  const { supabase } = await sessao();
  const eu = await perfil();
  const sp = await searchParams;
  const diaHoje = hoje(eu.fuso);
  const mes = mesValido(sp.mes) ? sp.mes : diaHoje.slice(0, 7);
  const primeiro = `${mes}-01`;
  const proximo = `${outroMes(mes, 1)}-01`;

  const campos = "id, valor, status, vencimento, pago_em, forma, descricao, sessao_id, paciente_id, pacientes(nome)";
  const [{ data: doMes, error: e1 }, { data: recebidos, error: e2 }, { data: pendentes, error: e3 }] = await Promise.all([
    supabase.from("pagamentos").select(campos).gte("vencimento", primeiro).lt("vencimento", proximo).order("vencimento"),
    supabase.from("pagamentos").select("valor").eq("status", "pago").gte("pago_em", primeiro).lt("pago_em", proximo),
    supabase.from("pagamentos").select("valor, vencimento, paciente_id, pacientes(nome, telefone)").eq("status", "pendente"),
  ]);
  // Uma falha não pode virar "Ninguém devendo" nem "R$ 0,00"
  const erro = e1 ?? e2 ?? e3;
  if (erro) {
    console.error("financeiro.ler", erro.code);
    throw new Error("Não foi possível carregar o financeiro.");
  }

  const soma = (l: { valor: number }[] | null) => (l ?? []).reduce((s, x) => s + Number(x.valor), 0);
  const recebido = soma(recebidos);
  const aReceber = soma(pendentes);
  const previstoMes = soma(doMes);

  // Quem deve: soma das cobranças pendentes por paciente, da mais antiga para a mais nova
  const devedores = new Map<string, { nome: string; telefone: string | null; total: number; qtd: number; desde: string }>();
  let aVencer = 0;
  for (const p of pendentes ?? []) {
    // O que ainda não venceu está em "A receber", mas não é dívida
    if (p.vencimento > diaHoje) {
      aVencer += Number(p.valor);
      continue;
    }
    const d = devedores.get(p.paciente_id) ?? {
      nome: p.pacientes?.nome ?? "Paciente",
      telefone: p.pacientes?.telefone ?? null,
      total: 0,
      qtd: 0,
      desde: p.vencimento,
    };
    d.total += Number(p.valor);
    d.qtd++;
    if (p.vencimento < d.desde) d.desde = p.vencimento;
    devedores.set(p.paciente_id, d);
  }
  const listaDevedores = [...devedores.entries()].sort((a, b) => a[1].desde.localeCompare(b[1].desde));
  const nav = "inline-flex size-12 items-center justify-center rounded-controle border-2 border-linha bg-white hover:border-ink";

  return (
    <>
      <Cabecalho
        titulo="Financeiro"
        subtitulo={maiuscula(mesAno(primeiro))}
        acoes={
          <>
            <div className="flex gap-1.5">
              <Link href={`/app/financeiro?mes=${outroMes(mes, -1)}`} className={nav} aria-label="Mês anterior">
                <ChevronLeft aria-hidden className="size-5" />
              </Link>
              {mes !== diaHoje.slice(0, 7) && (
                <Link href="/app/financeiro" className={`${botao.secundario} border-linha px-4`}>
                  Este mês
                </Link>
              )}
              <Link href={`/app/financeiro?mes=${outroMes(mes, 1)}`} className={nav} aria-label="Próximo mês">
                <ChevronRight aria-hidden className="size-5" />
              </Link>
            </div>
            <Link href="/app/financeiro/nova" className={botao.primario}>
              <Plus aria-hidden className="size-5" /> Nova cobrança
            </Link>
          </>
        }
      />

      <dl className="mb-4 grid gap-3 min-[360px]:grid-cols-2 md:grid-cols-3">
        <Numero rotulo="Recebido no mês" valor={recebido} destaque />
        <Numero rotulo="Cobrado no mês" valor={previstoMes} />
        <Numero rotulo="A receber (todos os meses)" valor={aReceber} />
      </dl>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        <Cartao titulo="Quem está devendo">
          {listaDevedores.length ? (
            <ul className="divide-y divide-linha">
              {listaDevedores.map(([id, d]) => (
                <li key={id}>
                  <Link href={`/app/pacientes/${id}`} className="flex min-h-14 items-center gap-3 py-2 hover:text-tinta">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{d.nome}</span>
                      <span className="tabular block text-sm text-ink-soft">
                        {d.qtd} {d.qtd === 1 ? "cobrança" : "cobranças"} desde {dataNumerica(d.desde)}
                      </span>
                    </span>
                    <span className="tabular font-bold">{reais(d.total)}</span>
                  </Link>
                  {/* A chave refaz o texto quando o total ou a chave Pix mudam */}
                  <Cobrar key={`${d.total}|${eu.chave_pix}`} nome={d.nome} telefone={d.telefone} total={d.total} chavePix={eu.chave_pix} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ink-soft">Ninguém devendo. Tudo em dia.</p>
          )}
          {aVencer > 0 && (
            <p className="tabular mt-3 text-[15px] text-ink-soft">Ainda por vencer: {reais(aVencer)}.</p>
          )}
        </Cartao>

        <Cartao titulo="Cobranças do mês">
          {doMes?.length ? (
            <ListaPagamentos pagamentos={doMes} fuso={eu.fuso} />
          ) : (
            <Vazio>
              Nenhuma cobrança com vencimento em {mesAno(primeiro)}. Elas aparecem quando você marca uma sessão como
              realizada.
            </Vazio>
          )}
        </Cartao>
      </div>

      <Cartao className="mt-4" titulo="Cobrança automática" acao={<EmBreve />}>
        <p className="text-ink-soft">
          Cobrar por Pix ou cartão direto pelo sistema, com baixa automática quando o paciente paga. Por enquanto, registre
          os pagamentos aqui à mão.
        </p>
      </Cartao>
    </>
  );
}

function Numero({ rotulo, valor, destaque }: { rotulo: string; valor: number; destaque?: boolean }) {
  return (
    <div className={`flex flex-col justify-between rounded-[14px] border p-4 sm:p-5 ${destaque ? "border-ink bg-ink text-white min-[360px]:max-md:col-span-2" : "border-linha bg-white"}`}>
      <dt className={`text-[15px] font-semibold ${destaque ? "text-white/80" : "text-ink-soft"}`}>{rotulo}</dt>
      <dd
        className={`tabular mt-1 whitespace-nowrap font-display font-extrabold leading-none tracking-[-0.03em] ${
          destaque ? "text-[32px]" : "text-[22px] sm:text-[32px]"
        }`}
      >
        {reais(valor)}
      </dd>
    </div>
  );
}
