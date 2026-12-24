import Link from "next/link";
import { novaCobranca } from "@/actions/financeiro";
import { Enviar, Formulario } from "@/components/app/formulario";
import { Cabecalho, Campo, CampoEscolha, Cartao, Vazio, botao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import { hoje } from "@/lib/datas";

export const metadata = { title: "Nova cobrança" };

export default async function Page() {
  const { supabase } = await sessao();
  const eu = await perfil();
  const { data: pacientes } = await supabase.from("pacientes").select("id, nome").eq("ativo", true).order("nome");

  return (
    <div className="max-w-2xl">
      <Cabecalho
        titulo="Nova cobrança"
        subtitulo="Para pacotes, sessões avulsas ou outros valores. Cobranças de sessão são criadas sozinhas."
        voltar={{ href: "/app/financeiro", rotulo: "Financeiro" }}
      />
      {pacientes?.length ? (
        <Cartao>
          <Formulario acao={novaCobranca} className="space-y-5">
            <CampoEscolha rotulo="Paciente" name="paciente_id" defaultValue="" required>
              <option value="" disabled>
                Escolha na lista
              </option>
              {pacientes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </CampoEscolha>
            <div className="grid grid-cols-2 gap-4">
              <Campo rotulo="Valor (R$)" name="valor" inputMode="decimal" required placeholder="150,00" />
              <Campo rotulo="Vencimento" name="vencimento" type="date" required defaultValue={hoje(eu.fuso)} />
            </div>
            <Campo rotulo="Descrição" name="descricao" maxLength={200} placeholder="Ex.: pacote de 4 sessões de janeiro" />
            <label className="flex items-center gap-3 py-1 text-[15px]">
              <input type="checkbox" name="ja_pago" value="1" className="size-5 accent-ink" />
              Já foi pago nesta data
            </label>
            <Enviar>Salvar cobrança</Enviar>
          </Formulario>
        </Cartao>
      ) : (
        <Vazio
          acao={
            <Link href="/app/pacientes/novo" className={botao.primario}>
              Cadastrar paciente
            </Link>
          }
        >
          Cadastre um paciente antes de lançar uma cobrança.
        </Vazio>
      )}
    </div>
  );
}
