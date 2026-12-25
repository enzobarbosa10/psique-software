// Peças do plano Pro: o convite para testar e o aviso de que algo faz parte dele.
import Link from "next/link";
import { iniciarTeste } from "@/actions/pro";
import { Enviar, Formulario } from "@/components/app/formulario";
import { SITE } from "@/config/site";
import { plano } from "@/lib/pro";

// Mostra o motivo e o próximo passo. O que já foi criado continua visível fora daqui.
export async function ConvitePro({ children }: { children: React.ReactNode }) {
  const { podeTestar, erro } = await plano();
  if (erro) {
    return (
      <p className="rounded-[14px] bg-gratis p-4 text-ink sm:p-5">
        Não foi possível conferir seu plano agora. Recarregue a página para tentar de novo.
      </p>
    );
  }
  return (
    <div className="rounded-[14px] bg-ocupada p-4 text-ink sm:p-5">
      <p className="font-display text-xl font-bold tracking-[-0.02em]">Faz parte do Pro</p>
      <p className="mt-1 max-w-[60ch] text-pretty">{children}</p>
      {podeTestar ? (
        <Formulario acao={iniciarTeste} className="mt-4">
          <Enviar enviando="Começando…">Testar por {SITE.trialDays} dias grátis</Enviar>
          <p className="mt-2 text-[15px]">Sem cartão. No fim, sua conta volta para o Grátis e nada é apagado.</p>
        </Formulario>
      ) : (
        <Link href="/app/plano" className="mt-3 inline-flex min-h-11 items-center font-bold underline decoration-2">
          Ver meu plano
        </Link>
      )}
    </div>
  );
}
