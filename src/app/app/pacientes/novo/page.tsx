import { criarPaciente } from "@/actions/pacientes";
import { FormPaciente } from "@/components/app/form-paciente";
import { Cabecalho, Cartao } from "@/components/app/ui";
import { perfil } from "@/lib/auth";

export const metadata = { title: "Novo paciente" };

export default async function Page() {
  const eu = await perfil();
  return (
    <div className="max-w-2xl">
      <Cabecalho titulo="Novo paciente" voltar={{ href: "/app/pacientes", rotulo: "Pacientes" }} />
      <Cartao>
        <FormPaciente acao={criarPaciente} valorPadrao={eu.valor_padrao} />
      </Cartao>
    </div>
  );
}
