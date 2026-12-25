"use client";

// Escolher um paciente da lista ou cadastrar um novo só com o nome, sem sair da tela.
// E a lista de pacientes com busca, que acontece só no aparelho: o nome buscado não vai para a URL.
import { useDeferredValue, useId, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Campo, CampoEscolha, Selo, Vazio, botao, campoClasse } from "@/components/app/ui";

export function SeletorPaciente({
  pacientes,
  inicial,
}: {
  pacientes: { id: string; nome: string }[];
  inicial?: string;
}) {
  const [valor, setValor] = useState(inicial ?? (pacientes.length ? "" : "novo"));
  return (
    <div className="space-y-4">
      <CampoEscolha rotulo="Paciente" name="paciente_id" value={valor} onChange={(e) => setValor(e.target.value)} required>
        {pacientes.length > 0 && (
          <option value="" disabled>
            Escolha na lista
          </option>
        )}
        <option value="novo">+ Paciente novo</option>
        {pacientes.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nome}
          </option>
        ))}
      </CampoEscolha>
      {valor === "novo" && (
        <Campo
          rotulo="Nome do paciente novo"
          name="novo_nome"
          required
          maxLength={120}
          autoComplete="off"
          autoFocus={pacientes.length > 0}
          dica="Você completa o cadastro depois, na ficha do paciente."
        />
      )}
    </div>
  );
}

type Paciente = { id: string; nome: string; telefone: string | null; origem: string; ativo: boolean };

// "João" e "joao" viram a mesma coisa
const simples = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export function BuscaPacientes({ pacientes, arquivados }: { pacientes: Paciente[]; arquivados: boolean }) {
  const id = useId();
  const [texto, setTexto] = useState("");
  const busca = useDeferredValue(texto.trim());
  const prontos = useMemo(() => pacientes.map((p) => ({ p, chave: simples(p.nome) })), [pacientes]);

  // Cada palavra vale sozinha: "ana souza" encontra "Ana Maria Souza"
  const palavras = simples(busca).split(/\s+/).filter(Boolean);
  const achados = prontos.filter((x) => palavras.every((w) => x.chave.includes(w))).map((x) => x.p);
  const daqui = achados.filter((p) => p.ativo !== arquivados);
  // Com busca, quem está do outro lado também aparece, separado
  const outros = palavras.length ? achados.filter((p) => p.ativo === arquivados) : [];
  const total = daqui.length + outros.length;

  if (!pacientes.some((p) => p.ativo !== arquivados)) {
    return arquivados ? (
      <Vazio>Nenhum paciente arquivado.</Vazio>
    ) : (
      <Vazio
        acao={
          <Link href="/app/pacientes/novo" className={botao.primario}>
            {pacientes.length ? "Cadastrar paciente" : "Cadastrar o primeiro paciente"}
          </Link>
        }
      >
        {pacientes.length
          ? "Todos os seus pacientes estão arquivados. Veja a lista abaixo ou cadastre alguém novo."
          : "Ainda não há pacientes. Cadastre aqui ou deixe que marquem pelo seu link de agendamento."}
      </Vazio>
    );
  }

  return (
    <>
      <form role="search" className="mb-4" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">
          Buscar pelo nome
        </label>
        {/* Sem "name": mesmo antes de a página ficar pronta, o nome buscado não vai para a URL */}
        <input
          id={id}
          type="search"
          enterKeyHint="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={120}
          autoComplete="off"
          spellCheck={false}
          className={campoClasse}
        />
      </form>
      <p role="status" className="sr-only">
        {palavras.length ? `${total} ${total === 1 ? "paciente encontrado" : "pacientes encontrados"}` : ""}
      </p>

      {palavras.length > 0 && total === 0 ? (
        <Vazio
          acao={
            <button type="button" className={botao.secundario} onClick={() => setTexto("")}>
              Limpar a busca
            </button>
          }
        >
          <span className="break-words">
            Nenhum paciente com “{busca}” no nome, nem entre os {arquivados ? "ativos" : "arquivados"}.
          </span>
        </Vazio>
      ) : (
        <>
          {daqui.length > 0 ? (
            <Lista pacientes={daqui} />
          ) : (
            <p className="text-ink-soft">Nenhum resultado entre os {arquivados ? "arquivados" : "ativos"}.</p>
          )}
          {outros.length > 0 && (
            <>
              <h2 className="mb-2 mt-6 font-display text-xl font-bold tracking-[-0.02em]">
                {arquivados ? "Entre os ativos" : "Entre os arquivados"}
              </h2>
              <Lista pacientes={outros} />
            </>
          )}
        </>
      )}
    </>
  );
}

function Lista({ pacientes }: { pacientes: Paciente[] }) {
  return (
    <ul className="divide-y divide-linha overflow-hidden rounded-[14px] border border-linha bg-white">
      {pacientes.map((p) => (
        <li key={p.id}>
          <Link
            href={`/app/pacientes/${p.id}`}
            className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-parede focus-visible:-outline-offset-4"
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
  );
}
