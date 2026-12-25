// Formulários de um paciente: enviar, acompanhar e abrir as respostas
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { cancelarFormulario, enviarFormulario } from "@/actions/formularios";
import { Copiar } from "@/components/app/copiar";
import { Enviar, Formulario } from "@/components/app/formulario";
import { CampoEscolha, Cartao, Selo, botao } from "@/components/app/ui";
import { SITE_URL } from "@/config/site";
import { dataNumerica, noFuso } from "@/lib/datas";
import { SITUACAO, type Situacao } from "@/lib/formularios";
import { linkWhatsApp } from "@/lib/formato";

const SELO: Record<Situacao, string> = {
  aguardando: "pendente",
  respondido: "realizada",
  cancelado: "cancelada",
  vencido: "arquivada",
};

export type LinhaFormulario = {
  id: string;
  titulo: string;
  token: string;
  criado_em: string;
  expira_em: string;
  respondido_em: string | null;
  situacao: Situacao;
};

export function CartaoFormularios({
  paciente,
  formularios,
  modelos,
  proAtivo,
  fuso,
}: {
  paciente: { id: string; nome: string; telefone: string | null };
  formularios: LinhaFormulario[];
  modelos: { chave: string; titulo: string }[];
  proAtivo: boolean;
  fuso: string;
}) {
  const dia = (iso: string) => dataNumerica(noFuso(iso, fuso).data);
  return (
    <Cartao titulo="Formulários" id="formularios">
      {formularios.length > 0 && (
        <ul className="mb-5 divide-y divide-linha">
          {formularios.map((f) => {
            const link = `${SITE_URL}/responder/${f.token}`;
            const whatsapp = linkWhatsApp(
              paciente.telefone,
              `Olá, ${paciente.nome.split(" ")[0]}! Antes da nossa sessão, responda este formulário: ${link}`,
            );
            return (
              <li key={f.id} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{f.titulo}</p>
                    <p className="tabular text-[15px] text-ink-soft">
                      {f.respondido_em
                        ? `Respondido em ${dia(f.respondido_em)}`
                        : `Criado em ${dia(f.criado_em)}${f.situacao === "aguardando" ? `, vale até ${dia(f.expira_em)}` : ""}`}
                    </p>
                  </div>
                  <Selo tipo={SELO[f.situacao]}>{SITUACAO[f.situacao]}</Selo>
                </div>
                {f.situacao === "respondido" && (
                  <Link href={`/app/formularios/${f.id}`} className="inline-flex min-h-11 items-center font-semibold underline">
                    Ver respostas
                  </Link>
                )}
                {f.situacao === "aguardando" && (
                  <>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Copiar texto={link} />
                      {whatsapp && (
                        <a href={whatsapp} target="_blank" rel="noreferrer" className={botao.secundario}>
                          <MessageCircle aria-hidden className="size-[18px]" /> Mandar no WhatsApp
                        </a>
                      )}
                    </div>
                    <Formulario acao={cancelarFormulario.bind(null, f.id, paciente.id)}>
                      <Enviar variante="discreto" enviando="Cancelando…" className="-ml-3">
                        Cancelar link
                      </Enviar>
                    </Formulario>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {proAtivo ? (
        <Formulario acao={enviarFormulario.bind(null, paciente.id)}>
          <div className="flex flex-wrap items-end gap-3">
            <CampoEscolha rotulo="Enviar formulário" name="modelo" className="min-w-0 flex-1 basis-56">
              {modelos.map((m) => (
                <option key={m.chave} value={m.chave}>
                  {m.titulo}
                </option>
              ))}
            </CampoEscolha>
            <Enviar enviando="Criando…">Criar link</Enviar>
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            Só quem tem o link responde, uma vez, em até 30 dias.{" "}
            <Link href="/app/modelos" className="font-semibold underline">
              Editar modelos
            </Link>
          </p>
        </Formulario>
      ) : (
        <p className="text-[15px] text-ink-soft">
          Envie uma anamnese por link e receba as respostas aqui.{" "}
          <Link href="/app/plano" className="font-semibold text-ink underline">
            Faz parte do Pro
          </Link>
          .
        </p>
      )}
    </Cartao>
  );
}
