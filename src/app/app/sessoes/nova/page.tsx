import { todosPacientes } from "@/app/app/sessoes/nova/pacientes";
import { criarSessao } from "@/actions/sessoes";
import { Enviar, Formulario } from "@/components/app/formulario";
import { SeletorPaciente } from "@/components/app/seletor-paciente";
import { Cabecalho, Campo, CampoEscolha, Cartao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import { dataValida, hoje, horaValida } from "@/lib/datas";
import { valorCampo } from "@/lib/formato";

export const metadata = { title: "Nova sessão" };

export default async function Page({ searchParams }: PageProps<"/app/sessoes/nova">) {
  const { supabase } = await sessao();
  const eu = await perfil();
  const sp = await searchParams;
  const pacientes = (await todosPacientes(supabase)).filter((p) => p.ativo).map(({ id, nome }) => ({ id, nome }));

  const data = dataValida(sp.data) ? sp.data : hoje(eu.fuso);
  const hora = horaValida(sp.hora) ? sp.hora : "";
  const paciente = typeof sp.paciente === "string" && pacientes.some((p) => p.id === sp.paciente) ? sp.paciente : undefined;

  return (
    <div className="max-w-2xl">
      <Cabecalho titulo="Nova sessão" voltar={{ href: `/app?semana=${data}`, rotulo: "Agenda" }} />
      <Cartao>
        <Formulario acao={criarSessao} className="space-y-5">
          <SeletorPaciente pacientes={pacientes} inicial={paciente} />
          <div className="grid gap-4 min-[360px]:grid-cols-2">
            <Campo rotulo="Data" name="data" type="date" required defaultValue={data} />
            <Campo rotulo="Horário" name="hora" type="time" required defaultValue={hora} step={300} />
            <Campo rotulo="Duração (min)" name="duracao" type="number" inputMode="numeric" min={15} max={240} defaultValue={eu.duracao_min} />
            <CampoEscolha rotulo="Modalidade" name="modalidade" defaultValue={eu.modalidades === "online" ? "online" : "presencial"}>
              <option value="presencial">Presencial</option>
              <option value="online">Online</option>
            </CampoEscolha>
          </div>
          <Campo
            rotulo="Valor (R$)"
            name="valor"
            inputMode="decimal"
            placeholder={eu.valor_padrao != null ? valorCampo(eu.valor_padrao) : "150,00"}
            dica={
              eu.valor_padrao != null
                ? "Em branco, vale o valor do cadastro do paciente ou o valor padrão dos ajustes."
                : "Em branco, vale o valor do cadastro do paciente. Sem valor, a sessão não gera cobrança."
            }
          />
          <CampoEscolha rotulo="Repetir" name="repetir" defaultValue="1">
            <option value="1">Não repetir</option>
            <option value="4">Toda semana, por 4 semanas</option>
            <option value="8">Toda semana, por 8 semanas</option>
            <option value="12">Toda semana, por 12 semanas</option>
            <option value="26">Toda semana, por 6 meses</option>
          </CampoEscolha>
          <Enviar enviando="Agendando…">Agendar sessão</Enviar>
        </Formulario>
      </Cartao>
    </div>
  );
}
