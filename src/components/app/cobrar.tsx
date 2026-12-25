"use client";

// Texto de cobrança pronto para a psicóloga revisar e mandar. Quem envia é ela: nada sai daqui sozinho,
// e o texto só vai para o WhatsApp quando ela toca no botão.
import Link from "next/link";
import { useState } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { CampoTexto, botao } from "@/components/app/ui";
import { linkWhatsApp, reais } from "@/lib/formato";

type Props = { nome: string; telefone: string | null; total: number; chavePix: string | null };

export function Cobrar({ nome, telefone, total, chavePix }: Props) {
  // Sem citar terapia, sessão nem motivo: a mensagem pode aparecer na tela bloqueada do paciente
  const [texto, setTexto] = useState(
    `Olá, ${nome.split(" ")[0]}! Passando para lembrar do valor em aberto: ${reais(total)}.` +
      (chavePix ? `\n\nMinha chave Pix: ${chavePix}` : "") +
      `\n\nSe já pagou, é só me avisar.`,
  );
  const [copia, setCopia] = useState<"" | "ok" | "erro">("");
  const whatsapp = linkWhatsApp(telefone, texto);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopia("ok");
    } catch {
      setCopia("erro");
    }
  }

  return (
    <details className="pb-2">
      <summary
        aria-label={`Cobrar ${nome}`}
        className="inline-flex min-h-11 cursor-pointer items-center rounded-controle text-[15px] font-bold underline decoration-2"
      >
        Cobrar
      </summary>
      <div className="mt-2 rounded-controle bg-parede p-3">
        <CampoTexto
          rotulo="Mensagem"
          rows={6}
          maxLength={1000}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setCopia("");
          }}
          dica={
            whatsapp
              ? "Revise antes de abrir. Você ainda toca em enviar no WhatsApp."
              : "Sem telefone com DDD na ficha. Copie o texto e mande por onde preferir."
          }
        />
        {!chavePix && (
          <p className="mt-2 text-sm text-ink-soft">
            Quer que a chave Pix já venha no texto?{" "}
            <Link href="/app/ajustes#pix" className="inline-flex min-h-11 items-center font-semibold underline">
              Cadastrar em Ajustes
            </Link>
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noreferrer" className={botao.primario}>
              <MessageCircle aria-hidden className="size-[18px]" /> Abrir no WhatsApp
            </a>
          )}
          <button type="button" onClick={copiar} className={whatsapp ? botao.secundario : botao.primario}>
            {copia === "ok" ? <Check aria-hidden className="size-[18px]" /> : <Copy aria-hidden className="size-[18px]" />}
            {copia === "ok" ? "Texto copiado" : "Copiar texto"}
          </button>
        </div>
        <p role="status" className={copia === "erro" ? "mt-2 text-[15px] font-semibold text-[#8c1d15]" : "sr-only"}>
          {copia === "ok" && "Texto copiado."}
          {copia === "erro" && "Não foi possível copiar. Selecione o texto acima e copie à mão."}
        </p>
        <p className="mt-3 text-sm text-ink-soft">Quando o pagamento cair, registre em “Registrar pagamento”, na cobrança.</p>
      </div>
    </details>
  );
}
