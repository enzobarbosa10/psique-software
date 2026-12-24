import { notFound } from "next/navigation";
import { editarPaciente } from "@/actions/pacientes";
import { FormPaciente } from "@/components/app/form-paciente";
import { Cabecalho, Cartao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";

export const metadata = { title: "Editar paciente" };

export default async function Page({ params }: PageProps<"/app/pacientes/[id]/editar">) {
  const { supabase } = await sessao();
  const { id } = await params;
  const [{ data: paciente }, eu] = await Promise.all([
    supabase.from("pacientes").select("*").eq("id", id).maybeSingle(),
    perfil(),
  ]);
  if (!paciente) notFound();

  return (
    <div className="max-w-2xl">
      <Cabecalho titulo="Editar paciente" voltar={{ href: `/app/pacientes/${id}`, rotulo: paciente.nome }} />
      <Cartao>
        <FormPaciente acao={editarPaciente.bind(null, id)} paciente={paciente} valorPadrao={eu.valor_padrao} />
      </Cartao>
    </div>
  );
}
