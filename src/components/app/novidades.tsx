// O que os pacientes fizeram sozinhos desde a última vez que ela marcou como visto:
// sessões marcadas, canceladas e remarcadas pelo link e formulários respondidos.
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { marcarVistas } from "@/actions/novidades";
import { Enviar, Formulario } from "@/components/app/formulario";
import { Cartao } from "@/components/app/ui";
import type { sessao } from "@/lib/auth";
import { diaCurto, noFuso } from "@/lib/datas";

type Banco = Awaited<ReturnType<typeof sessao>>["supabase"];
type Evento = {
  tipo: "marcou" | "remarcou" | "cancelou" | "respondeu";
  id: string;
  em: string;
  nome: string;
  // Início da sessão ou título do formulário
  assunto: string;
};

const LIMITE = 30;
const ABERTAS = 3;

// null quando a busca falha: a agenda abre mesmo assim, e o cartão avisa
export async function buscarNovidades(supabase: Banco, desde: string) {
  const sessoes = () =>
    supabase
      .from("sessoes")
      .select("id, inicio, criado_em, cancelada_pelo_paciente_em, remarcada_pelo_paciente_em, pacientes(nome)")
      .limit(LIMITE + 1);

  // Das mais antigas para as novas: se passar do limite, "marcar como visto" vai só até a última
  // mostrada, e o resto aparece em seguida. Assim nada some sem ter sido visto.
  const [marcadas, canceladas, remarcadas, respostas] = await Promise.all([
    sessoes().eq("origem", "link").neq("status", "cancelada").gt("criado_em", desde).order("criado_em"),
    sessoes().gt("cancelada_pelo_paciente_em", desde).order("cancelada_pelo_paciente_em"),
    sessoes().neq("status", "cancelada").gt("remarcada_pelo_paciente_em", desde).order("remarcada_pelo_paciente_em"),
    supabase
      .from("formularios")
      .select("id, titulo, respondido_em, pacientes(nome)")
      .gt("respondido_em", desde)
      .order("respondido_em")
      .limit(LIMITE + 1),
  ]);
  const error = marcadas.error ?? canceladas.error ?? remarcadas.error ?? respostas.error;
  if (error) {
    console.error("novidades.lista", error.code);
    return null;
  }

  type Linha = NonNullable<typeof marcadas.data>[number];
  const daSessao = (tipo: Evento["tipo"], s: Linha, em: string | null): Evento => ({
    tipo,
    id: s.id,
    em: em ?? "",
    nome: s.pacientes?.nome ?? "Paciente",
    assunto: s.inicio,
  });
  const todos: Evento[] = [
    ...(marcadas.data ?? []).map((s) => daSessao("marcou", s, s.criado_em)),
    ...(canceladas.data ?? []).map((s) => daSessao("cancelou", s, s.cancelada_pelo_paciente_em)),
    ...(remarcadas.data ?? []).map((s) => daSessao("remarcou", s, s.remarcada_pelo_paciente_em)),
    ...(respostas.data ?? []).map((f) => ({
      tipo: "respondeu" as const,
      id: f.id,
      em: f.respondido_em ?? "",
      nome: f.pacientes?.nome ?? "Paciente",
      assunto: f.titulo,
    })),
    // O banco devolve sempre em UTC, no mesmo formato: comparar o texto guarda os microssegundos
  ].sort((a, b) => (a.em < b.em ? -1 : a.em > b.em ? 1 : 0));

  const lote = todos.slice(0, LIMITE);
  // Uma linha por sessão. Se ela marcou e já remarcou, basta "marcou", com o horário atual.
  const porItem = new Map<string, Evento>();
  for (const e of lote) {
    const chave = e.tipo === "respondeu" ? `f${e.id}` : `s${e.id}`;
    if (e.tipo === "remarcou" && porItem.get(chave)?.tipo === "marcou") continue;
    porItem.set(chave, e);
  }
  return {
    itens: [...porItem.values()].sort((a, b) => (a.em < b.em ? 1 : -1)),
    ate: lote.at(-1)?.em ?? null,
    haMais: todos.length > LIMITE,
  };
}

const FRASE = { marcou: "Marcou para", remarcou: "Remarcou para", cancelou: "Cancelou a sessão de" };

export function Novidades({ dados, fuso }: { dados: Awaited<ReturnType<typeof buscarNovidades>>; fuso: string }) {
  if (!dados)
    return (
      <Cartao titulo="Novidades" className="mb-5">
        <p className="text-ink-soft">Não foi possível carregar as novidades agora. A página tenta de novo sozinha em instantes.</p>
      </Cartao>
    );
  const { itens, ate, haMais } = dados;
  if (!itens.length || !ate) return null;

  const linha = (e: Evento) => {
    let texto = `Respondeu “${e.assunto}”`;
    if (e.tipo !== "respondeu") {
      const q = noFuso(e.assunto, fuso);
      texto = `${FRASE[e.tipo]} ${diaCurto(q.data)}, às ${q.hora}`;
    }
    return (
      <li key={`${e.tipo}-${e.id}`} className="border-t border-linha">
        <Link
          href={e.tipo === "respondeu" ? `/app/formularios/${e.id}` : `/app/sessoes/${e.id}`}
          className="flex min-h-14 items-center gap-3 py-2 hover:underline"
        >
          <span className="min-w-0 flex-1 break-words">
            <span className="block font-semibold">{e.nome}</span>
            <span className="tabular block text-[15px] text-ink-soft">{texto}</span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-soft" />
        </Link>
      </li>
    );
  };

  return (
    <Cartao
      titulo={`Novidades (${itens.length}${haMais ? "+" : ""})`}
      acao={
        <Formulario acao={marcarVistas.bind(null, ate)}>
          <Enviar variante="secundario" enviando="Marcando…">
            Marcar como visto
          </Enviar>
        </Formulario>
      }
      className="mb-5"
    >
      <ul>{itens.slice(0, ABERTAS).map(linha)}</ul>
      {itens.length > ABERTAS && (
        <details className="border-t border-linha">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline decoration-2 underline-offset-4">
            Outras {itens.length - ABERTAS}
          </summary>
          <ul>{itens.slice(ABERTAS).map(linha)}</ul>
        </details>
      )}
      {haMais && (
        <p className="mt-3 text-[15px] text-ink-soft">Há mais novidades. Marque estas como vistas para ver as próximas.</p>
      )}
    </Cartao>
  );
}
