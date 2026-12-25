// Formulário de bloqueio e lista dos próximos, com as sessões já marcadas em cada período.
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { criarBloqueio, removerBloqueio } from "@/actions/folgas";
import { Enviar, Formulario } from "@/components/app/formulario";
import { Campo } from "@/components/app/ui";
import { diaCurto, noFuso, somarDias } from "@/lib/datas";
import { maiuscula } from "@/lib/formato";

const TIPOS = [
  { valor: "dia", nome: "Dia inteiro" },
  { valor: "periodo", nome: "Vários dias" },
  { valor: "horas", nome: "Algumas horas" },
];

// Os campos de cada tipo aparecem por CSS, conforme a opção marcada no próprio formulário
export function FormFolga({ hoje }: { hoje: string }) {
  return (
    <Formulario acao={criarBloqueio} limparAoSalvar className="group space-y-4">
      <fieldset>
        <legend className="mb-1.5 text-[15px] font-semibold">O que bloquear</legend>
        <div className="flex flex-wrap gap-1.5">
          {TIPOS.map((t, i) => (
            <label
              key={t.valor}
              className="relative inline-flex min-h-11 cursor-pointer items-center rounded-controle border-2 border-linha bg-white px-3 text-[15px] font-semibold has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink"
            >
              <input type="radio" name="tipo" value={t.valor} defaultChecked={i === 0} className="sr-only" />
              {t.nome}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 min-[400px]:grid-cols-2">
        <Campo rotulo="Dia" name="data" type="date" required min={hoje} defaultValue={hoje} />
        <Campo
          rotulo="Até o dia"
          name="ate"
          type="date"
          min={hoje}
          className="hidden group-has-[[value=periodo]:checked]:block"
        />
      </div>
      <div className="hidden grid-cols-2 gap-4 group-has-[[value=horas]:checked]:grid">
        <Campo rotulo="Das" name="inicio" type="time" step={300} defaultValue="08:00" />
        <Campo rotulo="Até" name="fim" type="time" step={300} defaultValue="12:00" />
      </div>
      <Campo rotulo="Motivo (opcional)" name="motivo" maxLength={120} autoComplete="off" dica="Só você vê." />
      <Enviar enviando="Bloqueando…">Bloquear</Enviar>
    </Formulario>
  );
}

type Folga = {
  id: string;
  inicio: string;
  fim: string;
  motivo: string | null;
  sessoes: { id: string; inicio: string; pacientes: { nome: string } | null }[];
  totalSessoes: number;
};

// "Qui., 24 de dez." e o ano só quando não é o atual
function dia(data: string, hoje: string) {
  const ano = data.slice(0, 4);
  return `${diaCurto(data)}${ano === hoje.slice(0, 4) ? "" : ` de ${ano}`}`;
}

function periodo(b: Folga, fuso: string, hoje: string) {
  const a = noFuso(b.inicio, fuso);
  const z = noFuso(b.fim, fuso);
  if (a.hora === "00:00" && z.hora === "00:00") {
    const ultimo = somarDias(z.data, -1);
    return ultimo === a.data
      ? { quando: dia(a.data, hoje), detalhe: "Dia inteiro" }
      : { quando: `${dia(a.data, hoje)} a ${dia(ultimo, hoje)}`, detalhe: "Dias inteiros" };
  }
  return a.data === z.data
    ? { quando: dia(a.data, hoje), detalhe: `${a.hora} às ${z.hora}` }
    : { quando: `${dia(a.data, hoje)} a ${dia(z.data, hoje)}`, detalhe: `Das ${a.hora} do primeiro dia às ${z.hora} do último` };
}

export function ListaFolgas({ lista, total, fuso, hoje }: { lista: Folga[]; total: number; fuso: string; hoje: string }) {
  if (!lista.length) return <p className="text-ink-soft">Nenhum bloqueio daqui para a frente.</p>;
  return (
    <>
      <ul className="divide-y divide-linha">
        {lista.map((b) => {
          const { quando, detalhe } = periodo(b, fuso, hoje);
          const resto = b.totalSessoes - b.sessoes.length;
          return (
            <li key={b.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-x-3">
                <div className="min-w-0 flex-1 basis-40">
                  <p className="tabular font-semibold">{maiuscula(quando)}</p>
                  <p className="tabular text-[15px] text-ink-soft">{detalhe}</p>
                  {b.motivo && <p className="break-words text-[15px]">{b.motivo}</p>}
                </div>
                <Formulario acao={removerBloqueio.bind(null, b.id)} className="-ml-3">
                  <Enviar variante="discreto" enviando="Removendo…">
                    Remover<span className="sr-only"> bloqueio de {quando}, {detalhe}</span>
                  </Enviar>
                </Formulario>
              </div>
              {b.totalSessoes > 0 && (
                <div className="mt-2 rounded-controle bg-gratis/25 p-3">
                  <p className="text-[15px] font-semibold">
                    {b.totalSessoes === 1
                      ? "1 sessão já marcada neste período. Ela continua na agenda: abra para remarcar ou cancelar."
                      : `${b.totalSessoes} sessões já marcadas neste período. Elas continuam na agenda: abra para remarcar ou cancelar.`}
                  </p>
                  <ul className="mt-1">
                    {b.sessoes.map((s) => {
                      const q = noFuso(s.inicio, fuso);
                      return (
                        <li key={s.id}>
                          <Link
                            href={`/app/sessoes/${s.id}`}
                            className="flex min-h-11 items-center gap-2 text-[15px] underline decoration-1 hover:decoration-2"
                          >
                            <span className="min-w-0 flex-1 break-words">
                              <span className="tabular">
                                {dia(q.data, hoje)}, {q.hora}
                              </span>{" "}
                              <span className="font-semibold">{s.pacientes?.nome ?? "Paciente"}</span>
                            </span>
                            <ChevronRight aria-hidden className="size-[18px] shrink-0" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  {resto > 0 && (
                    <p className="mt-1 text-[15px]">
                      E mais {resto}. Veja{" "}
                      <Link href={`/app?semana=${noFuso(b.inicio, fuso).data}`} className="font-semibold underline">
                        a agenda do período
                      </Link>
                      .
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {total > lista.length && (
        <p className="mt-4 text-[15px] text-ink-soft">
          Mostrando os {lista.length} primeiros de {total} bloqueios.
        </p>
      )}
    </>
  );
}
