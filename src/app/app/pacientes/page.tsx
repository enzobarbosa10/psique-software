import Link from "next/link";
import { Plus } from "lucide-react";
import { todosPacientes } from "@/app/app/sessoes/nova/pacientes";
import { BuscaPacientes } from "@/components/app/seletor-paciente";
import { Cabecalho, botao } from "@/components/app/ui";
import { sessao } from "@/lib/auth";

export const metadata = { title: "Pacientes" };

export default async function Page({ searchParams }: PageProps<"/app/pacientes">) {
  const { supabase } = await sessao();
  const arquivados = (await searchParams).arquivados === "1";
  const pacientes = await todosPacientes(supabase);
  const ativos = pacientes.filter((p) => p.ativo).length;
  const guardados = pacientes.length - ativos;

  return (
    <>
      <Cabecalho
        titulo={arquivados ? "Arquivados" : "Pacientes"}
        voltar={arquivados ? { href: "/app/pacientes", rotulo: "Pacientes" } : undefined}
        subtitulo={
          arquivados
            ? "Pacientes arquivados continuam com o prontuário guardado."
            : `${ativos} ${ativos === 1 ? "paciente ativo" : "pacientes ativos"}`
        }
        acoes={
          !arquivados && (
            <Link href="/app/pacientes/novo" className={botao.primario}>
              <Plus aria-hidden className="size-5" /> Novo paciente
            </Link>
          )
        }
      />

      <BuscaPacientes pacientes={pacientes} arquivados={arquivados} />

      <p className="mt-6 text-center">
        <Link
          href={arquivados ? "/app/pacientes" : "/app/pacientes?arquivados=1"}
          className="inline-flex min-h-11 items-center text-[15px] font-semibold text-ink-soft underline decoration-2 hover:text-ink"
        >
          {arquivados ? "Ver pacientes ativos" : `Ver arquivados${guardados ? ` (${guardados})` : ""}`}
        </Link>
      </p>
    </>
  );
}
