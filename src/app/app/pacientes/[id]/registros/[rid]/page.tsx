import { notFound } from "next/navigation";
import { editarRegistro } from "@/actions/prontuario";
import { EditorRegistro } from "@/components/app/editor-registro";
import { Cabecalho, Cartao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import { dataNumerica, noFuso } from "@/lib/datas";
import { Versoes } from "./versoes";

export const metadata = { title: "Editar registro" };

const MAX_VERSOES = 100;

export default async function Page({ params }: PageProps<"/app/pacientes/[id]/registros/[rid]">) {
  const { supabase } = await sessao();
  const { id, rid } = await params;
  const eu = await perfil();
  const [{ data: r, error: erroR }, { data: p, error: erroP }, { data: versoes, error: erroV }] = await Promise.all([
    supabase.from("registros").select("id, data, conteudo, atualizado_em").eq("id", rid).eq("paciente_id", id).maybeSingle(),
    supabase.from("pacientes").select("nome").eq("id", id).maybeSingle(),
    supabase
      .from("registros_versoes")
      .select("id, data, substituida_em")
      .eq("registro_id", rid)
      .order("id", { ascending: false })
      .limit(MAX_VERSOES),
  ]);
  const erro = erroR ?? erroP;
  if (erro?.code === "22P02") notFound(); // código malformado no endereço
  if (erroV) console.error("versoes.listar", erroV.code);
  if (erro) {
    console.error("registros.abrir", erro.code);
    return (
      <div className="max-w-3xl">
        <Cabecalho titulo="Editar registro" voltar={{ href: `/app/pacientes/${id}`, rotulo: "Paciente" }} />
        <p role="alert" className="rounded-controle bg-[#fde8e6] px-4 py-3 font-semibold text-[#8c1d15]">
          Não foi possível abrir este registro agora. Ele continua guardado. Recarregue a página para tentar de novo.
        </p>
      </div>
    );
  }
  if (!r || !p) notFound();

  return (
    <div className="max-w-3xl space-y-4">
      <Cabecalho titulo="Editar registro" voltar={{ href: `/app/pacientes/${id}`, rotulo: p.nome }} />
      <Cartao>
        <EditorRegistro
          chave={`registro:${r.id}`}
          acao={editarRegistro.bind(null, id, r.id)}
          registro={{ conteudo: r.conteudo, data: r.data, atualizado_em: r.atualizado_em }}
          data={r.data}
          rotulo="Registro"
          linhas={14}
          botaoSalvar="Salvar alterações"
          voltar={`/app/pacientes/${id}`}
        />
      </Cartao>

      <Cartao titulo="Versões anteriores">
        {erroV ? (
          <p role="alert" className="font-semibold text-[#8c1d15]">
            Não foi possível carregar as versões anteriores. Elas continuam guardadas. Recarregue a página para tentar de novo.
          </p>
        ) : versoes?.length ? (
          <>
            <p className="mb-2 text-[15px] text-ink-soft">
              O que estava escrito antes de cada alteração. Estas versões não podem ser mudadas nem apagadas.
              {versoes.length === MAX_VERSOES && ` Aqui estão as ${MAX_VERSOES} mais recentes.`}
            </p>
            <Versoes
              versoes={versoes.map((v) => {
                const l = noFuso(v.substituida_em, eu.fuso);
                return {
                  id: v.id,
                  titulo: `Valeu até ${dataNumerica(l.data)}, às ${l.hora}`,
                  data: dataNumerica(v.data),
                };
              })}
            />
          </>
        ) : (
          <p className="text-[15px] text-ink-soft">
            Nenhuma alteração guardada. Quando você mudar o texto ou a data, a versão anterior aparece aqui.
          </p>
        )}
      </Cartao>
    </div>
  );
}
