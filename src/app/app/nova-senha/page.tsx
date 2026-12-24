import { novaSenha } from "@/actions/auth";
import { Enviar, Formulario } from "@/components/app/formulario";
import { Cabecalho, Campo, Cartao } from "@/components/app/ui";

export const metadata = { title: "Nova senha" };

export default function Page() {
  return (
    <div className="max-w-lg">
      <Cabecalho titulo="Nova senha" voltar={{ href: "/app/ajustes", rotulo: "Ajustes" }} />
      <Cartao>
        <Formulario acao={novaSenha} className="space-y-4" limparAoSalvar>
          <Campo rotulo="Nova senha" name="senha" type="password" autoComplete="new-password" required minLength={8} dica="Pelo menos 8 caracteres." />
          <Campo rotulo="Repita a nova senha" name="confirmar" type="password" autoComplete="new-password" required />
          <Enviar>Trocar senha</Enviar>
        </Formulario>
      </Cartao>
    </div>
  );
}
