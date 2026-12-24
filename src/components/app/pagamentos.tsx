// Lista de cobranças com as ações de receber, desfazer e excluir
import Link from "next/link";
import { desfazerPago, excluirCobranca, marcarPago } from "@/actions/financeiro";
import { Enviar, Formulario } from "@/components/app/formulario";
import { Campo, CampoEscolha, Selo } from "@/components/app/ui";
import { dataNumerica, hoje } from "@/lib/datas";
import { FORMAS, reais } from "@/lib/formato";

export type LinhaPagamento = {
  id: string;
  valor: number;
  status: string;
  vencimento: string;
  pago_em: string | null;
  forma: string | null;
  descricao: string | null;
  sessao_id: string | null;
  paciente_id?: string;
  pacientes: { nome: string } | null;
};

export function ListaPagamentos({
  pagamentos,
  fuso,
  semPaciente,
  semLinkSessao,
}: {
  pagamentos: LinhaPagamento[];
  fuso: string;
  semPaciente?: boolean;
  semLinkSessao?: boolean;
}) {
  return (
    <ul className="divide-y divide-linha">
      {pagamentos.map((g) => (
        <li key={g.id} className="py-3">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              {!semPaciente && g.pacientes && (
                <p className="font-semibold">
                  {g.paciente_id ? (
                    <Link href={`/app/pacientes/${g.paciente_id}`} className="-my-2.5 flex min-h-11 items-center break-words hover:underline">
                      {g.pacientes.nome}
                    </Link>
                  ) : (
                    g.pacientes.nome
                  )}
                </p>
              )}
              <p className="tabular text-[15px] text-ink-soft">
                {g.descricao ?? (g.sessao_id ? "Sessão" : "Cobrança")} · {dataNumerica(g.vencimento)}
                {g.status === "pago" && g.pago_em && (
                  <>
                    {" "}
                    · pago em {dataNumerica(g.pago_em)}
                    {g.forma && ` (${FORMAS[g.forma]})`}
                  </>
                )}
              </p>
              {g.sessao_id && !semLinkSessao && (
                <Link href={`/app/sessoes/${g.sessao_id}`} className="-my-1.5 inline-flex min-h-11 items-center text-sm font-semibold text-ink-soft underline">
                  Ver sessão
                </Link>
              )}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="tabular font-bold">{reais(g.valor)}</span>
              <Selo tipo={g.status}>{g.status === "pago" ? "Pago" : "Pendente"}</Selo>
            </div>
          </div>

          {g.status === "pendente" ? (
            <details className="mt-2">
              <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-controle text-[15px] font-bold underline decoration-2">
                Registrar pagamento
              </summary>
              <Formulario acao={marcarPago.bind(null, g.id)} className="mt-2 rounded-controle bg-parede p-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <CampoEscolha rotulo="Forma" name="forma" defaultValue="pix">
                    {Object.entries(FORMAS).map(([v, r]) => (
                      <option key={v} value={v}>
                        {r}
                      </option>
                    ))}
                  </CampoEscolha>
                  <Campo rotulo="Data" name="pago_em" type="date" defaultValue={hoje(fuso)} />
                </div>
                <Enviar className="mt-3">Confirmar pagamento</Enviar>
              </Formulario>
              <Formulario acao={excluirCobranca.bind(null, g.id)} className="mt-2">
                <Enviar variante="discreto" enviando="Excluindo…" className="-ml-3">
                  Excluir cobrança
                </Enviar>
              </Formulario>
            </details>
          ) : (
            <Formulario acao={desfazerPago.bind(null, g.id)} className="mt-1">
              <Enviar variante="discreto" enviando="Desfazendo…" className="-ml-3">
                Desfazer pagamento
              </Enviar>
            </Formulario>
          )}
        </li>
      ))}
    </ul>
  );
}
