// Entrada do sistema, com link no topo da landing.
// As contas são criadas por quem administra (npm run acesso), então não há "criar conta" nem "esqueci a senha".
import { Suspense } from "react";
import { entrar } from "@/actions/auth";
import { Enviar, Formulario } from "@/components/app/formulario";
import { TelaAcesso } from "@/components/app/tela-acesso";
import { Campo } from "@/components/app/ui";
import { destinoSeguro } from "@/lib/seguranca";

export const metadata = { title: "Entrar", robots: { index: false, follow: false } };

export default function Page({ searchParams }: PageProps<"/login">) {
  return (
    <TelaAcesso
      titulo="Entrar"
      subtitulo="Use o usuário e a senha que você recebeu."
      rodape={<p className="text-ink-soft">Esqueceu a senha? Fale com quem te deu o acesso.</p>}
    >
      <Formulario acao={entrar} className="space-y-4">
        <Suspense>
          <Voltar searchParams={searchParams} />
        </Suspense>
        <Campo
          rotulo="Usuário"
          name="usuario"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={60}
          required
        />
        <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
        <Enviar className="w-full" enviando="Entrando…">
          Entrar
        </Enviar>
      </Formulario>
    </TelaAcesso>
  );
}

async function Voltar({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { voltar } = await searchParams;
  return typeof voltar === "string" ? <input type="hidden" name="voltar" value={destinoSeguro(voltar)} /> : null;
}
