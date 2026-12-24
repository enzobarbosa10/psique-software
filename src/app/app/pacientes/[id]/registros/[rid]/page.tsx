import { notFound } from "next/navigation";
import { editarRegistro } from "@/actions/prontuario";
import { Enviar, Formulario } from "@/components/app/formulario";
import { Cabecalho, Campo, CampoTexto, Cartao } from "@/components/app/ui";
import { sessao } from "@/lib/auth";

export const metadata = { title: "Editar registro" };

export default async function Page({ params }: PageProps<"/app/pacientes/[id]/registros/[rid]">) {
  const { supabase } = await sessao();
  const { id, rid } = await params;
  const [{ data: r }, { data: p }] = await Promise.all([
    supabase.from("registros").select("id, data, conteudo").eq("id", rid).eq("paciente_id", id).maybeSingle(),
    supabase.from("pacientes").select("nome").eq("id", id).maybeSingle(),
  ]);
  if (!r || !p) notFound();

  return (
    <div className="max-w-3xl">
      <Cabecalho titulo="Editar registro" voltar={{ href: `/app/pacientes/${id}`, rotulo: p.nome }} />
      <Cartao>
        <Formulario acao={editarRegistro.bind(null, r.id, `/app/pacientes/${id}`)} className="space-y-4">
          <Campo rotulo="Data" name="data" type="date" defaultValue={r.data} className="w-44" />
          <CampoTexto rotulo="Registro" name="conteudo" rows={14} maxLength={50000} defaultValue={r.conteudo} />
          <Enviar>Salvar alterações</Enviar>
        </Formulario>
      </Cartao>
    </div>
  );
}
