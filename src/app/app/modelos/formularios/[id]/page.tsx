// Edita um modelo de formulário: um pronto, um dela ou um novo.
import { notFound } from "next/navigation";
import { apagarModeloFormulario, salvarModeloFormulario } from "@/actions/formularios";
import { EditorPerguntas } from "@/components/app/editor-perguntas";
import { Enviar, Formulario } from "@/components/app/formulario";
import { ConvitePro } from "@/components/app/pro";
import { Cabecalho, Campo, CampoTexto, Cartao } from "@/components/app/ui";
import { sessao } from "@/lib/auth";
import { MODELOS_FORM, comoPerguntas, ehBaseForm } from "@/lib/formularios";
import { plano } from "@/lib/pro";

export const metadata = { title: "Modelo de formulário" };

const UUID = /^[0-9a-f-]{36}$/;

export default async function Page({ params }: PageProps<"/app/modelos/formularios/[id]">) {
  const { supabase } = await sessao();
  const { id } = await params;
  const { ativo, erro: erroPlano } = await plano();
  const base = ehBaseForm(id) ? id : null;
  const novo = id === "novo";
  if (!novo && !base && !UUID.test(id)) notFound();

  const { data: dela, error } = novo
    ? { data: null, error: null }
    : await supabase
        .from("modelos_formulario")
        .select("titulo, introducao, perguntas")
        .eq(base ? "base" : "id", id)
        .maybeSingle();
  // Sem isto, a falha abriria o modelo original, e salvar apagaria a versão dela
  if (error && error.code !== "22P02") {
    console.error("formularios.abrirModelo", error.code);
    throw new Error("Não foi possível carregar o modelo.");
  }
  // Não dá para dizer que ela está no Grátis sem ter lido o plano
  if (erroPlano) throw new Error("Não foi possível ler o plano.");
  const modelo = dela
    ? { ...dela, perguntas: comoPerguntas(dela.perguntas) }
    : base
      ? MODELOS_FORM[base]
      : novo
        ? {
            titulo: "",
            introducao: "",
            perguntas: [{ id: "p1", texto: "", tipo: "longa" as const, opcoes: [], obrigatoria: false }],
          }
        : null;
  if (!modelo) notFound();

  return (
    <div className="max-w-3xl">
      <Cabecalho titulo={novo ? "Novo formulário" : modelo.titulo} voltar={{ href: "/app/modelos", rotulo: "Modelos" }} />
      {ativo ? (
        <Cartao>
          <Formulario acao={salvarModeloFormulario.bind(null, id)} className="space-y-5">
            <Campo rotulo="Título" name="titulo" required maxLength={120} defaultValue={modelo.titulo} dica="O paciente vê este título." />
            <CampoTexto
              rotulo="Apresentação (opcional)"
              name="introducao"
              rows={3}
              maxLength={1000}
              defaultValue={modelo.introducao ?? ""}
            />
            <EditorPerguntas iniciais={modelo.perguntas} />
            <p className="text-[15px] text-ink-soft">
              Use perguntas suas. Testes psicológicos têm regras próprias do CFP e direitos autorais, e não devem ser aplicados
              por aqui.
            </p>
            <Enviar>Salvar formulário</Enviar>
          </Formulario>
        </Cartao>
      ) : (
        <div className="space-y-4">
          <ConvitePro>Edite este formulário e envie por link para o paciente responder no celular.</ConvitePro>
          <Cartao titulo="Prévia">
            <ol className="list-decimal space-y-2 pl-5">
              {modelo.perguntas.map((p) => (
                <li key={p.id}>{p.texto}</li>
              ))}
            </ol>
          </Cartao>
        </div>
      )}
      {dela && (
        <Formulario acao={apagarModeloFormulario.bind(null, id)} className="mt-6">
          <Enviar variante={base ? "secundario" : "perigo"} enviando={base ? "Restaurando…" : "Apagando…"}>
            {base ? "Voltar ao formulário original" : "Apagar modelo"}
          </Enviar>
          <p className="mt-2 text-sm text-ink-soft">Os formulários já enviados não mudam.</p>
        </Formulario>
      )}
    </div>
  );
}
