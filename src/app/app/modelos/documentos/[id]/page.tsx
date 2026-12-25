// Edita um modelo de documento: um pronto, um dela ou um novo.
import { notFound } from "next/navigation";
import { apagarModeloDocumento, salvarModeloDocumento } from "@/actions/documentos";
import { Enviar, Formulario } from "@/components/app/formulario";
import { ConvitePro } from "@/components/app/pro";
import { Cabecalho, Campo, CampoTexto, Cartao } from "@/components/app/ui";
import { sessao } from "@/lib/auth";
import { CAMPOS, MODELOS_DOC, ehBaseDoc } from "@/lib/documentos";
import { plano } from "@/lib/pro";

export const metadata = { title: "Modelo de documento" };

const UUID = /^[0-9a-f-]{36}$/;

export default async function Page({ params }: PageProps<"/app/modelos/documentos/[id]">) {
  const { supabase } = await sessao();
  const { id } = await params;
  const { ativo } = await plano();
  const base = ehBaseDoc(id) ? id : null;
  const novo = id === "novo";
  if (!novo && !base && !UUID.test(id)) notFound();

  const { data: dela, error } = novo
    ? { data: null, error: null }
    : await supabase.from("modelos_documento").select("titulo, corpo").eq(base ? "base" : "id", id).maybeSingle();
  if (error && error.code !== "22P02") {
    console.error("documentos.lerModelo", error.code);
    throw new Error("Não foi possível carregar o modelo.");
  }
  const modelo = dela ?? (base ? MODELOS_DOC[base] : novo ? { titulo: "", corpo: "" } : null);
  if (!modelo) notFound();

  return (
    <div className="max-w-3xl">
      <Cabecalho titulo={novo ? "Novo modelo" : modelo.titulo} voltar={{ href: "/app/modelos", rotulo: "Modelos" }} />
      {ativo ? (
        <Cartao>
          <Formulario acao={salvarModeloDocumento.bind(null, id)} className="space-y-4">
            <Campo rotulo="Título" name="titulo" required maxLength={120} defaultValue={modelo.titulo} />
            <CampoTexto
              rotulo="Texto"
              name="corpo"
              rows={9}
              maxLength={10000}
              defaultValue={modelo.corpo}
              dica="Seu nome, CRP, data e linha de assinatura entram sozinhos no fim da folha."
            />
            <details className="rounded-controle bg-parede px-4 py-1">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Campos que se preenchem sozinhos</summary>
              <dl className="grid gap-x-6 gap-y-1.5 pb-3 pt-1 text-[15px] sm:grid-cols-2">
                {Object.entries(CAMPOS).map(([campo, rotulo]) => (
                  <div key={campo} className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold" translate="no">{`{{${campo}}}`}</dt>
                    <dd className="text-ink-soft">{rotulo}</dd>
                  </div>
                ))}
              </dl>
            </details>
            <Enviar>Salvar modelo</Enviar>
          </Formulario>
        </Cartao>
      ) : (
        <div className="space-y-4">
          <ConvitePro>Edite este modelo e emita documentos já preenchidos com os dados da sessão.</ConvitePro>
          <Cartao titulo="Prévia">
            <p className="whitespace-pre-wrap leading-relaxed">{modelo.corpo}</p>
          </Cartao>
        </div>
      )}
      {dela && (
        <Formulario acao={apagarModeloDocumento.bind(null, id)} className="mt-6">
          <Enviar variante={base ? "secundario" : "perigo"} enviando={base ? "Restaurando…" : "Apagando…"}>
            {base ? "Voltar ao texto original" : "Apagar modelo"}
          </Enviar>
          <p className="mt-2 text-sm text-ink-soft">Os documentos já emitidos não mudam.</p>
        </Formulario>
      )}
    </div>
  );
}
