// Respostas de um formulário, na ordem das perguntas enviadas.
import { notFound } from "next/navigation";
import { Imprimir } from "@/components/app/imprimir";
import { Cabecalho, Cartao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import { dataNumerica, noFuso } from "@/lib/datas";
import { comoPerguntas, type Respostas } from "@/lib/formularios";

export const metadata = { title: "Respostas" };

export default async function Page({ params }: PageProps<"/app/formularios/[id]">) {
  const { supabase } = await sessao();
  const { id } = await params;
  const eu = await perfil();
  const { data: f, error } = await supabase
    .from("formularios")
    .select("titulo, perguntas, respostas, respondido_em, paciente_id, pacientes(nome)")
    .eq("id", id)
    .maybeSingle();
  // 22P02: o endereço não tem um código válido, então a página não existe mesmo
  if (error && error.code !== "22P02") {
    console.error("formularios.respostas", error.code);
    throw new Error("Não foi possível carregar as respostas.");
  }
  if (!f?.respondido_em) notFound();

  const respostas = (f.respostas ?? {}) as Respostas;
  const quando = noFuso(f.respondido_em, eu.fuso);

  return (
    <div className="max-w-3xl">
      <Cabecalho
        titulo={f.titulo}
        voltar={{ href: `/app/pacientes/${f.paciente_id}#formularios`, rotulo: f.pacientes?.nome ?? "Paciente" }}
        subtitulo={
          <span className="tabular">
            Respondido em {dataNumerica(quando.data)}, às {quando.hora}
          </span>
        }
        acoes={
          <span className="print:hidden">
            <Imprimir />
          </span>
        }
      />
      <Cartao className="print:border-0 print:p-0">
        <dl className="space-y-6">
          {comoPerguntas(f.perguntas).map((q) => {
            const r = respostas[q.id];
            return (
              <div key={q.id} className="break-inside-avoid">
                <dt className="font-bold">{q.texto}</dt>
                <dd className={`mt-1 whitespace-pre-wrap break-words leading-relaxed ${r ? "" : "text-ink-soft"}`}>
                  {Array.isArray(r) ? r.join(", ") : r || "Sem resposta"}
                </dd>
              </div>
            );
          })}
        </dl>
      </Cartao>
    </div>
  );
}
