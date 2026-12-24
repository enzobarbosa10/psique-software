// Feedback de quem usa: vai para o banco e avisa quem administra.
import { enviarFeedback } from "@/actions/feedback";
import { Enviar, Formulario } from "@/components/app/formulario";
import { Cabecalho, CampoEscolha, CampoTexto, Cartao } from "@/components/app/ui";
import { sessao } from "@/lib/auth";
import { TIPOS_FEEDBACK } from "@/lib/formato";

export const metadata = { title: "Feedback" };

export default async function Page({ searchParams }: PageProps<"/app/feedback">) {
  await sessao();
  const { de } = await searchParams;
  const pagina = typeof de === "string" && de.startsWith("/app") ? de : null;

  return (
    <>
      <Cabecalho titulo="Feedback" subtitulo="Conte o que travou, o que faltou ou o que ajudou." />
      <Cartao className="max-w-2xl">
        <Formulario acao={enviarFeedback.bind(null, pagina)} className="space-y-4" limparAoSalvar>
          <CampoEscolha rotulo="Tipo" name="tipo" defaultValue="problema">
            {Object.entries(TIPOS_FEEDBACK).map(([v, r]) => (
              <option key={v} value={v}>
                {r}
              </option>
            ))}
          </CampoEscolha>
          <CampoTexto
            rotulo="Mensagem"
            name="mensagem"
            rows={6}
            maxLength={4000}
            required
            dica="Não escreva nomes nem informações de pacientes."
          />
          <Enviar enviando="Enviando…">Enviar feedback</Enviar>
        </Formulario>
      </Cartao>
    </>
  );
}
