// Folgas: bloquear dias ou horários e ver as sessões que já estavam marcadas neles.
import { FormFolga, ListaFolgas } from "@/components/app/folgas";
import { Cabecalho, Cartao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import { agoraMs, hoje } from "@/lib/datas";

export const metadata = { title: "Folgas" };

const MAX_BLOQUEIOS = 50;
const MAX_SESSOES = 20;

export default async function Page() {
  const { supabase } = await sessao();
  const eu = await perfil();
  const agora = agoraMs();

  const { data: bloqueios, count, error } = await supabase
    .from("bloqueios")
    .select("id, inicio, fim, motivo", { count: "exact" })
    .gt("fim", new Date(agora).toISOString())
    .order("inicio")
    .limit(MAX_BLOQUEIOS);
  if (error) {
    console.error("folgas.lista", error.code);
    throw new Error("Não foi possível carregar as folgas.");
  }

  const lista = await Promise.all(
    bloqueios.map(async (b) => {
      const r = await supabase
        .from("sessoes")
        .select("id, inicio, pacientes(nome)", { count: "exact" })
        .eq("status", "agendada")
        .lt("inicio", b.fim)
        .gt("fim", new Date(Math.max(new Date(b.inicio).getTime(), agora)).toISOString())
        .order("inicio")
        .limit(MAX_SESSOES);
      if (r.error) {
        console.error("folgas.sessoes", r.error.code);
        throw new Error("Não foi possível carregar as sessões das folgas.");
      }
      return { ...b, sessoes: r.data, totalSessoes: r.count ?? r.data.length };
    }),
  );
  const diaHoje = hoje(eu.fuso);

  return (
    <>
      <Cabecalho
        titulo="Folgas"
        voltar={{ href: "/app", rotulo: "Agenda" }}
        subtitulo="O que você bloquear sai dos horários livres da agenda e do seu link."
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <Cartao titulo="Bloquear">
          <FormFolga hoje={diaHoje} />
        </Cartao>
        <Cartao titulo="Próximos bloqueios">
          <ListaFolgas lista={lista} total={count ?? lista.length} fuso={eu.fuso} hoje={diaHoje} />
        </Cartao>
      </div>
    </>
  );
}
