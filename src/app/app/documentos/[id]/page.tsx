// O documento emitido, em formato de folha. Na impressão sai só a folha.
import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cancelarDocumento } from "@/actions/documentos";
import { Enviar, Formulario } from "@/components/app/formulario";
import { Imprimir } from "@/components/app/imprimir";
import { Cabecalho, Selo } from "@/components/app/ui";
import { sessao } from "@/lib/auth";
import { dataExtensa } from "@/lib/datas";

const carregar = cache(async (id: string) => {
  const { supabase } = await sessao();
  const { data, error } = await supabase
    .from("documentos")
    .select("id, titulo, corpo, assinante_nome, assinante_crp, emitido_em, cancelado_em, paciente_id, pacientes(nome)")
    .eq("id", id)
    .maybeSingle();
  // 22P02: o endereço não tem um código válido, então o documento não existe
  if (error && error.code !== "22P02") {
    console.error("documentos.ler", error.code);
    throw new Error("Não foi possível carregar o documento.");
  }
  return data;
});

// O navegador usa este título como nome do PDF
export async function generateMetadata({ params }: PageProps<"/app/documentos/[id]">): Promise<Metadata> {
  const d = await carregar((await params).id);
  return { title: d ? { absolute: `${d.titulo} - ${d.pacientes?.nome ?? ""}` } : "Documento" };
}

export default async function Page({ params }: PageProps<"/app/documentos/[id]">) {
  const { id } = await params;
  const d = await carregar(id);
  if (!d) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <div className="print:hidden">
        <Cabecalho
          titulo={d.titulo}
          voltar={{ href: `/app/pacientes/${d.paciente_id}`, rotulo: d.pacientes?.nome ?? "Paciente" }}
          subtitulo={d.cancelado_em ? <Selo tipo="cancelada">Cancelado</Selo> : undefined}
          acoes={d.cancelado_em ? undefined : <Imprimir />}
        />
      </div>

      <article className="border border-linha bg-white px-6 py-10 sm:px-14 sm:py-16 print:border-0 print:p-0">
        {d.cancelado_em && <p className="mb-8 border-2 border-ink p-2 text-center font-bold">Documento cancelado, sem validade</p>}
        <h2 className="text-balance text-center font-display text-2xl font-bold">{d.titulo}</h2>
        <p className="mt-10 whitespace-pre-wrap break-words text-lg leading-loose">{d.corpo}</p>
        <p className="mt-10 text-lg">{dataExtensa(d.emitido_em)}.</p>
        <div className="mx-auto mt-24 max-w-sm break-inside-avoid border-t border-ink pt-2 text-center">
          <p className="font-bold">{d.assinante_nome}</p>
          {d.assinante_crp && <p>CRP {d.assinante_crp}</p>}
        </div>
      </article>

      {!d.cancelado_em && (
        <div className="mt-6 print:hidden">
          <p className="mb-6 text-[15px] text-ink-soft">
            Assine à mão na linha ou, no PDF, com uma assinatura digital como a do gov.br.
          </p>
          <Formulario acao={cancelarDocumento.bind(null, d.id, d.paciente_id)}>
            <Enviar variante="perigo" enviando="Cancelando…">
              Cancelar documento
            </Enviar>
            <p className="mt-2 text-sm text-ink-soft">Continua na ficha do paciente, marcado como cancelado. Não dá para desfazer.</p>
          </Formulario>
        </div>
      )}
    </div>
  );
}
