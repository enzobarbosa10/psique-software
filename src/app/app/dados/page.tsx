// Seus dados: a psicóloga baixa tudo o que é dela, em qualquer plano.
import { Cabecalho, Cartao } from "@/components/app/ui";
import { sessao } from "@/lib/auth";
import { Baixar } from "./baixar";

export const metadata = { title: "Seus dados" };

const PLANILHAS = [
  { arquivo: "pacientes", titulo: "Pacientes", texto: "Cadastro e contato de todos, inclusive os arquivados." },
  { arquivo: "sessoes", titulo: "Sessões", texto: "Data, horário, paciente, status e valor de cada sessão." },
  { arquivo: "pagamentos", titulo: "Pagamentos", texto: "Cobranças pendentes e pagas, com vencimento e forma." },
];

export default async function Page() {
  await sessao();
  return (
    <div className="max-w-3xl">
      <Cabecalho
        titulo="Seus dados"
        voltar={{ href: "/app/ajustes", rotulo: "Ajustes" }}
        subtitulo="Baixe uma cópia quando quiser, em qualquer plano. Baixar não apaga nada daqui."
      />
      <div className="space-y-4">
        <p className="rounded-[14px] border-2 border-ink bg-white p-4 sm:p-5">
          <strong className="block">Os arquivos têm dados sigilosos dos seus pacientes.</strong>
          Guarde em lugar seguro, protegido por senha, e não envie por WhatsApp ou e-mail. Em computador compartilhado, apague
          da pasta de downloads depois de guardar.
        </p>

        <Cartao titulo="Planilhas">
          <p className="mb-2 text-[15px] text-ink-soft">Arquivos CSV, que abrem no Excel e no Google Planilhas.</p>
          <ul className="divide-y divide-linha">
            {PLANILHAS.map((p) => (
              <li key={p.arquivo} className="flex flex-col gap-3 py-4 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h3 className="font-bold">{p.titulo}</h3>
                  <p className="text-[15px] text-ink-soft">{p.texto}</p>
                </div>
                <div className="sm:max-w-[50%] sm:shrink-0">
                  <Baixar arquivo={p.arquivo} rotulo={`Baixar ${p.titulo.toLowerCase()}`} />
                </div>
              </li>
            ))}
          </ul>
        </Cartao>

        <Cartao titulo="Cópia completa">
          <p className="mb-4 text-[15px] text-ink-soft">
            Um arquivo JSON com tudo: pacientes, sessões, pagamentos, prontuário com as versões anteriores, rascunhos,
            documentos, formulários e respostas, modelos, folgas e ajustes. Serve de cópia de segurança ou para levar a outro
            sistema. Os feedbacks que você enviou não entram.
          </p>
          <Baixar arquivo="completo" rotulo="Baixar cópia completa" />
        </Cartao>

        <Cartao titulo="Prontuário em PDF">
          <p className="text-[15px] text-ink-soft">
            Para o prontuário de um paciente em formato de leitura, abra a ficha dele e escolha Imprimir prontuário.
          </p>
        </Cartao>
      </div>
    </div>
  );
}
