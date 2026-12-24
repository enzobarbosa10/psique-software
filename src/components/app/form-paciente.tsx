// Campos do cadastro de paciente, usados para criar e para editar
import { Enviar, Formulario } from "@/components/app/formulario";
import { Campo, CampoTexto } from "@/components/app/ui";
import type { Paciente } from "@/lib/database.types";
import type { Estado } from "@/lib/estado";
import { valorCampo } from "@/lib/formato";

export function FormPaciente({
  acao,
  paciente,
  valorPadrao,
}: {
  acao: (e: Estado, fd: FormData) => Promise<Estado>;
  paciente?: Paciente;
  valorPadrao?: number | null;
}) {
  return (
    <Formulario acao={acao} className="space-y-5">
      <Campo rotulo="Nome" name="nome" required maxLength={120} autoComplete="off" defaultValue={paciente?.nome} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          rotulo="Telefone (WhatsApp)"
          name="telefone"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          placeholder="(11) 98888-7777"
          defaultValue={paciente?.telefone ?? ""}
        />
        <Campo rotulo="E-mail" name="email" type="email" inputMode="email" autoComplete="off" defaultValue={paciente?.email ?? ""} />
        <Campo rotulo="Data de nascimento" name="nascimento" type="date" defaultValue={paciente?.nascimento ?? ""} />
        <Campo
          rotulo="Valor da sessão (R$)"
          name="valor_sessao"
          inputMode="decimal"
          placeholder={valorPadrao != null ? valorCampo(valorPadrao) : "150,00"}
          defaultValue={valorCampo(paciente?.valor_sessao)}
          dica={valorPadrao != null ? "Em branco, vale o valor padrão dos ajustes." : undefined}
        />
      </div>
      <Campo
        rotulo="Contato de emergência"
        name="contato_emergencia"
        maxLength={200}
        autoComplete="off"
        placeholder="Nome e telefone"
        defaultValue={paciente?.contato_emergencia ?? ""}
      />
      <CampoTexto
        rotulo="Observações"
        name="observacoes"
        rows={3}
        maxLength={2000}
        defaultValue={paciente?.observacoes ?? ""}
        dica="Para combinados práticos (horário fixo, convênio, quem paga). O conteúdo clínico vai no prontuário."
      />
      <Enviar>{paciente ? "Salvar alterações" : "Cadastrar paciente"}</Enviar>
    </Formulario>
  );
}
