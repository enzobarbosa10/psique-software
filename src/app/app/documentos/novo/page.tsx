// Emite um documento: escolhe o modelo e a sessão, revisa o texto preenchido e confirma.
import { notFound } from "next/navigation";
import { emitirDocumento } from "@/actions/documentos";
import { Enviar, Formulario } from "@/components/app/formulario";
import { ConvitePro } from "@/components/app/pro";
import { Cabecalho, Campo, CampoEscolha, CampoTexto, Cartao, botao } from "@/components/app/ui";
import { perfil, sessao } from "@/lib/auth";
import { dataNumerica, hoje, noFuso } from "@/lib/datas";
import { MODELOS_DOC, preencher, valorPorExtenso } from "@/lib/documentos";
import { STATUS_SESSAO, reais } from "@/lib/formato";
import { plano } from "@/lib/pro";

export const metadata = { title: "Novo documento" };

const um = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function Page({ searchParams }: PageProps<"/app/documentos/novo">) {
  const { supabase } = await sessao();
  const eu = await perfil();
  const sp = await searchParams;
  const pacienteId = um(sp.paciente);
  const sessaoId = um(sp.sessao);
  const camposSessao = "id, inicio, fim, status, valor, pagamentos(valor, status)";

  const [{ data: p, error: erroPaciente }, { data: sessoes, error: erroSessoes }, { data: dela, error: erroModelos }, { ativo }] = await Promise.all([
    supabase.from("pacientes").select("id, nome").eq("id", pacienteId).maybeSingle(),
    supabase
      .from("sessoes")
      .select(camposSessao)
      .eq("paciente_id", pacienteId)
      .neq("status", "cancelada")
      .order("inicio", { ascending: false })
      .limit(60),
    supabase.from("modelos_documento").select("id, base, titulo, corpo").order("criado_em"),
    plano(),
  ]);
  // 22P02: o endereço não tem um código de paciente válido
  if (erroPaciente?.code === "22P02") notFound();
  const erro = erroPaciente ?? erroSessoes ?? erroModelos;
  if (erro) {
    console.error("documentos.novo", erro.code);
    throw new Error("Não foi possível carregar os dados do documento.");
  }
  if (!p) notFound();

  // A lista traz as 60 mais recentes; a sessão pedida pode ser mais antiga
  if (sessaoId && !sessoes?.some((x) => x.id === sessaoId)) {
    const { data: antiga, error } = await supabase
      .from("sessoes")
      .select(camposSessao)
      .eq("id", sessaoId)
      .eq("paciente_id", p.id)
      .maybeSingle();
    if (error?.code === "22P02" || (!error && !antiga)) notFound();
    if (error) {
      console.error("documentos.novo.sessao", error.code);
      throw new Error("Não foi possível carregar a sessão do documento.");
    }
    if (antiga) sessoes?.push(antiga);
  }

  const modelos = [
    ...Object.entries(MODELOS_DOC).map(([chave, m]) => {
      const editado = dela?.find((d) => d.base === chave);
      return { chave, titulo: editado?.titulo ?? m.titulo, corpo: editado?.corpo ?? m.corpo };
    }),
    ...(dela ?? []).filter((d) => !d.base).map((d) => ({ chave: d.id, titulo: d.titulo, corpo: d.corpo })),
  ];
  const modelo = modelos.find((m) => m.chave === um(sp.modelo)) ?? modelos[0];
  const s = sessoes?.find((x) => x.id === sessaoId);
  const ini = s && noFuso(s.inicio, eu.fuso);
  const pagamento = [s?.pagamentos ?? []].flat()[0];
  const valor = pagamento?.valor ?? s?.valor;
  const hojeData = hoje(eu.fuso);

  const corpo = preencher(modelo.corpo, {
    paciente: p.nome,
    data_sessao: ini && dataNumerica(ini.data),
    hora_inicio: ini?.hora,
    hora_fim: s && noFuso(s.fim, eu.fuso).hora,
    valor: valor ? reais(Number(valor)).replace(/\u00a0/g, " ") : null,
    valor_extenso: valor ? valorPorExtenso(Number(valor)) : null,
    profissional: eu.nome,
    crp: eu.crp,
    hoje: dataNumerica(hojeData),
  });

  const avisos: string[] = [];
  if (modelo.chave === "recibo") {
    if (s && pagamento?.status !== "pago") avisos.push("Esta sessão ainda não está marcada como paga.");
    avisos.push(
      "Se você atende como pessoa física, o recibo que vale para o imposto de renda é o do Receita Saúde. Este serve como comprovante para o paciente.",
    );
  }
  if (modelo.chave === "declaracao") {
    if (s && s.status !== "realizada") avisos.push("Esta sessão ainda não está marcada como realizada.");
    avisos.push("A declaração só comprova o comparecimento: não inclua sintomas nem diagnóstico.");
  }
  if (!eu.crp) avisos.push("Seu CRP está vazio em Ajustes, então não vai aparecer na assinatura.");

  return (
    <div className="max-w-3xl">
      <Cabecalho titulo="Novo documento" voltar={{ href: `/app/pacientes/${p.id}`, rotulo: p.nome }} />
      {!ativo ? (
        <ConvitePro>Emita recibos e declarações de comparecimento já preenchidos com os dados da sessão.</ConvitePro>
      ) : (
        <div className="space-y-4">
          <Cartao titulo="O que emitir">
            <form action="/app/documentos/novo" className="grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="paciente" value={p.id} />
              <CampoEscolha rotulo="Modelo" name="modelo" key={`m-${modelo.chave}`} defaultValue={modelo.chave}>
                {modelos.map((m) => (
                  <option key={m.chave} value={m.chave}>
                    {m.titulo}
                  </option>
                ))}
              </CampoEscolha>
              <CampoEscolha rotulo="Sessão" name="sessao" key={`s-${s?.id}`} defaultValue={s?.id ?? ""}>
                <option value="">Sem sessão</option>
                {sessoes?.map((x) => {
                  const l = noFuso(x.inicio, eu.fuso);
                  return (
                    <option key={x.id} value={x.id}>
                      {dataNumerica(l.data)}, {l.hora} ({STATUS_SESSAO[x.status].toLowerCase()})
                    </option>
                  );
                })}
              </CampoEscolha>
              <button type="submit" className={`${botao.secundario} sm:col-span-2 sm:justify-self-start`}>
                Preencher o texto
              </button>
            </form>
          </Cartao>

          <Cartao titulo="Revise antes de emitir">
            <ul className="mb-4 space-y-2 rounded-controle bg-parede px-4 py-3 text-[15px]">
              {avisos.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <Formulario
              key={`${modelo.chave}-${s?.id}`}
              acao={emitirDocumento.bind(null, p.id, s?.id ?? null)}
              className="space-y-4"
            >
              <Campo rotulo="Título" name="titulo" required maxLength={120} defaultValue={modelo.titulo} />
              <CampoTexto
                rotulo="Texto"
                name="corpo"
                rows={8}
                maxLength={10000}
                defaultValue={corpo}
                dica="Troque o que estiver entre colchetes. Seu nome, CRP e a linha de assinatura entram no fim da folha."
              />
              <Campo rotulo="Data do documento" name="emitido_em" type="date" defaultValue={hojeData} className="w-44" />
              <Enviar enviando="Emitindo…">Emitir documento</Enviar>
              <p className="text-sm text-ink-soft">Depois de emitido, o texto não muda. Se sair errado, cancele e emita outro.</p>
            </Formulario>
          </Cartao>
        </div>
      )}
    </div>
  );
}
