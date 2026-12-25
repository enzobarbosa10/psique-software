// Aviso de que o Pro está acabando (2 dias antes) ou acabou. Fica no topo do sistema, sem cobrir nada.
// Fechado, só volta na próxima fase: o cookie guarda a fase e a data do plano, sem nada da pessoa.
import { cookies } from "next/headers";
import Link from "next/link";
import { X } from "lucide-react";
import { fecharAvisoPlano } from "@/actions/pro";
import { perfil } from "@/lib/auth";
import { agoraMs, dataNumerica, noFuso, somarDias } from "@/lib/datas";
import { COOKIE_AVISO, plano } from "@/lib/pro";

const DOIS_DIAS = 2 * 86_400_000;

export async function AvisoPlano() {
  const { ativo, emTeste, ate } = await plano();
  if (!ate) return null;
  const fim = new Date(ate).getTime();
  const agora = agoraMs();
  if (fim - agora > DOIS_DIAS) return null;

  const chave = `${ativo ? "acabando" : "acabou"}.${fim}`;
  if ((await cookies()).get(COOKIE_AVISO)?.value === chave) return null;

  const { fuso } = await perfil();
  const quando = noFuso(ate, fuso);
  const hoje = noFuso(new Date(agora), fuso).data;
  const dia =
    quando.data === hoje
      ? `hoje, às ${quando.hora}`
      : quando.data === somarDias(hoje, 1)
        ? `amanhã, às ${quando.hora}`
        : `em ${dataNumerica(quando.data)}`;

  return (
    <aside
      aria-label="Aviso do plano"
      className={`mb-5 flex items-start gap-2 rounded-[14px] py-2 pl-4 pr-2 text-ink print:hidden ${ativo ? "bg-ocupada" : "bg-gratis"}`}
    >
      <div className="min-w-0 flex-1 py-2">
        <p className="text-pretty">
          <strong>{ativo ? `${emTeste ? "Seu teste do Pro" : "Seu Pro"} acaba ${dia}.` : "Seu Pro acabou."}</strong>{" "}
          {ativo ? "Depois, sua conta volta para o Grátis" : "Sua conta está no Grátis"} e nada do que você criou é apagado.
        </p>
        <Link href="/app/plano" className="inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4">
          Ver meu plano
        </Link>
      </div>
      <form action={fecharAvisoPlano.bind(null, chave)}>
        <button
          type="submit"
          aria-label="Fechar o aviso do plano"
          className="inline-flex size-11 items-center justify-center rounded-controle hover:bg-white/50"
        >
          <X aria-hidden className="size-5" />
        </button>
      </form>
    </aside>
  );
}
