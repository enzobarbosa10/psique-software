import Link from "next/link";
import { ChevronRight, Plus, Search } from "lucide-react";
import { Cabecalho, Selo, Vazio, botao, campoClasse } from "@/components/app/ui";
import { sessao } from "@/lib/auth";

export const metadata = { title: "Pacientes" };

export default async function Page({ searchParams }: PageProps<"/app/pacientes">) {
  const { supabase } = await sessao();
  const sp = await searchParams;
  const busca = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const arquivados = sp.arquivados === "1";

  let consulta = supabase
    .from("pacientes")
    .select("id, nome, telefone, origem, criado_em")
    .eq("ativo", !arquivados)
    .order("nome")
    .limit(500);
  if (busca) consulta = consulta.ilike("nome", `%${busca.replace(/[%_\\]/g, "\\$&")}%`);
  const { data: pacientes, error } = await consulta;
  if (error) throw new Error("Não foi possível carregar os pacientes.");

  return (
    <>
      <Cabecalho
        titulo={arquivados ? "Arquivados" : "Pacientes"}
        subtitulo={
          arquivados
            ? "Pacientes arquivados continuam com o prontuário guardado."
            : `${pacientes.length} ${pacientes.length === 1 ? "paciente ativo" : "pacientes ativos"}${busca ? " na busca" : ""}`
        }
        acoes={
          !arquivados && (
            <Link href="/app/pacientes/novo" className={botao.primario}>
              <Plus aria-hidden className="size-5" /> Novo paciente
            </Link>
          )
        }
      />

      <form role="search" className="mb-4 flex gap-2" action="/app/pacientes">
        {arquivados && <input type="hidden" name="arquivados" value="1" />}
        <label htmlFor="busca" className="sr-only">
          Buscar pelo nome
        </label>
        <input
          id="busca"
          name="q"
          type="search"
          defaultValue={busca}
          placeholder="Buscar pelo nome"
          autoComplete="off"
          className={`${campoClasse} flex-1`}
        />
        <button type="submit" className={`${botao.secundario} px-4`}>
          <Search aria-hidden className="size-5" />
          <span className="sr-only sm:not-sr-only">Buscar</span>
        </button>
      </form>

      {pacientes.length === 0 ? (
        <Vazio
          acao={
            !busca &&
            !arquivados && (
              <Link href="/app/pacientes/novo" className={botao.primario}>
                Cadastrar o primeiro paciente
              </Link>
            )
          }
        >
          {busca
            ? `Nenhum paciente com “${busca}” no nome.`
            : arquivados
              ? "Nenhum paciente arquivado."
              : "Ainda não há pacientes. Cadastre aqui ou deixe que marquem pelo seu link de agendamento."}
        </Vazio>
      ) : (
        <ul className="divide-y divide-linha overflow-hidden rounded-[14px] border border-linha bg-white">
          {pacientes.map((p) => (
            <li key={p.id}>
              <Link
                href={`/app/pacientes/${p.id}`}
                className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-parede"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.nome}</span>
                  {p.telefone && <span className="tabular block text-[15px] text-ink-soft">{p.telefone}</span>}
                </span>
                {p.origem === "link" && <Selo tipo="link">Pelo link</Selo>}
                <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-soft" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-6 text-center">
        <Link
          href={arquivados ? "/app/pacientes" : "/app/pacientes?arquivados=1"}
          className="inline-flex min-h-11 items-center text-[15px] font-semibold text-ink-soft underline decoration-2 hover:text-ink"
        >
          {arquivados ? "Ver pacientes ativos" : "Ver arquivados"}
        </Link>
      </p>
    </>
  );
}
