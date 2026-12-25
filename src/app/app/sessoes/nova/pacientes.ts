import "server-only";
import type { sessao } from "@/lib/auth";

type Banco = Awaited<ReturnType<typeof sessao>>["supabase"];
export type PacienteLista = { id: string; nome: string; telefone: string | null; origem: string; ativo: boolean };

// Todos os pacientes, em ordem alfabética. O Supabase devolve no máximo 1.000 linhas por pedido,
// então busca em partes até a contagem do banco bater: ninguém some da lista em silêncio.
export async function todosPacientes(supabase: Banco): Promise<PacienteLista[]> {
  const todos: PacienteLista[] = [];
  for (;;) {
    let consulta = supabase
      .from("pacientes")
      .select("id, nome, telefone, origem, ativo", { count: "exact" })
      .order("id")
      .limit(1000);
    const ultimo = todos.at(-1);
    if (ultimo) consulta = consulta.gt("id", ultimo.id);
    const { data, count, error } = await consulta;
    if (error || count == null) {
      console.error("pacientes.lista", error?.code);
      throw new Error("Não foi possível carregar os pacientes.");
    }
    todos.push(...data);
    // A contagem é do que ainda faltava antes deste pedido
    if (!data.length || data.length >= count) break;
  }
  return todos.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
}
