// Modelos de documentos e de formulários: os prontos e os criados por ela.
import Link from "next/link";
import { Plus } from "lucide-react";
import { ConvitePro } from "@/components/app/pro";
import { Cabecalho, Cartao, Selo, botao } from "@/components/app/ui";
import { sessao } from "@/lib/auth";
import { MODELOS_DOC } from "@/lib/documentos";
import { MODELOS_FORM } from "@/lib/formularios";
import { plano } from "@/lib/pro";

export const metadata = { title: "Modelos" };

type Linha = { id: string; base: string | null; titulo: string };

// Prontos primeiro (com o título dela, se já editou), depois os criados por ela
function juntar(prontos: Record<string, { titulo: string }>, dela: Linha[]) {
  return [
    ...Object.entries(prontos).map(([chave, m]) => {
      const editado = dela.find((d) => d.base === chave);
      return { chave, titulo: editado?.titulo ?? m.titulo, editado: !!editado };
    }),
    ...dela.filter((d) => !d.base).map((d) => ({ chave: d.id, titulo: d.titulo, editado: false })),
  ];
}

export default async function Page() {
  const { supabase } = await sessao();
  const [{ data: docs, error: erroDocs }, { data: forms, error: erroForms }, { ativo }] = await Promise.all([
    supabase.from("modelos_documento").select("id, base, titulo").order("criado_em"),
    supabase.from("modelos_formulario").select("id, base, titulo").order("criado_em"),
    plano(),
  ]);
  const erro = erroDocs ?? erroForms;
  if (erro) {
    console.error("modelos.listar", erro.code);
    throw new Error("Não foi possível carregar os modelos.");
  }

  return (
    <>
      <Cabecalho titulo="Modelos" voltar={{ href: "/app/ajustes", rotulo: "Ajustes" }} />
      {!ativo && (
        <div className="mb-4">
          <ConvitePro>Emita recibos e declarações e envie formulários de anamnese a partir destes modelos.</ConvitePro>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <Lista
          titulo="Documentos"
          texto="Para emitir, abra uma sessão ou a ficha do paciente."
          pasta="documentos"
          linhas={juntar(MODELOS_DOC, docs ?? [])}
          ativo={ativo}
        />
        <Lista
          titulo="Formulários"
          texto="Para enviar, abra a ficha do paciente."
          pasta="formularios"
          linhas={juntar(MODELOS_FORM, forms ?? [])}
          ativo={ativo}
        />
      </div>
    </>
  );
}

function Lista({
  titulo,
  texto,
  pasta,
  linhas,
  ativo,
}: {
  titulo: string;
  texto: string;
  pasta: string;
  linhas: ReturnType<typeof juntar>;
  ativo: boolean;
}) {
  return (
    <Cartao titulo={titulo}>
      <p className="mb-3 text-[15px] text-ink-soft">{texto}</p>
      <ul className="divide-y divide-linha">
        {linhas.map((m) => (
          <li key={m.chave}>
            <Link href={`/app/modelos/${pasta}/${m.chave}`} className="flex min-h-12 items-center gap-3 py-2 font-semibold hover:text-tinta">
              <span className="min-w-0 flex-1 break-words">{m.titulo}</span>
              {m.editado && <Selo tipo="link">Editado</Selo>}
              <span aria-hidden>→</span>
            </Link>
          </li>
        ))}
      </ul>
      {ativo && (
        <Link href={`/app/modelos/${pasta}/novo`} className={`${botao.secundario} mt-4`}>
          <Plus aria-hidden className="size-5" /> Novo modelo
        </Link>
      )}
    </Cartao>
  );
}
