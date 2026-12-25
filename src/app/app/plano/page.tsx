// O plano da conta: situação, teste grátis, o que o Pro já tem e o interesse em assinar.
import Link from "next/link";
import { iniciarTeste, registrarInteresse } from "@/actions/pro";
import { Enviar, Formulario } from "@/components/app/formulario";
import { Cabecalho, Cartao, EmBreve } from "@/components/app/ui";
import { SITE, brl } from "@/config/site";
import { perfil, sessao } from "@/lib/auth";
import { dataNumerica, noFuso } from "@/lib/datas";
import { plano } from "@/lib/pro";

export const metadata = { title: "Plano" };

const TEM_HOJE = [
  { titulo: "Documentos", texto: "Recibo e declaração de comparecimento a partir de modelos que você edita." },
  { titulo: "Formulários", texto: "Anamnese por link, com as respostas na ficha do paciente." },
];

const EM_BREVE = [
  { titulo: "Lembretes por WhatsApp", texto: "Confirmação e lembrete da sessão enviados sozinhos." },
  { titulo: "Transcrição de sessão", texto: "A fala vira texto, com o consentimento do paciente." },
  { titulo: "IA clínica", texto: "Rascunhos de evolução e resumos para você revisar." },
];

export default async function Page() {
  const { supabase, id } = await sessao();
  const [eu, p, { data: interesse, error }] = await Promise.all([
    perfil(),
    plano(),
    supabase.from("interesses_pro").select("criado_em").eq("profissional_id", id).maybeSingle(),
  ]);
  if (error) console.error("plano.interesse", error.code);
  if (p.erro || error) throw new Error("Não foi possível carregar seu plano.");
  const ate = p.ate && dataNumerica(noFuso(p.ate, eu.fuso).data);

  return (
    <div className="max-w-3xl">
      <Cabecalho titulo="Seu plano" voltar={{ href: "/app/ajustes", rotulo: "Ajustes" }} />
      <div className="space-y-4">
        <section className={`rounded-[14px] p-5 text-ink sm:p-6 ${p.ativo ? "bg-ocupada" : "bg-gratis"}`}>
          <h2 className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.02em]">
            {p.ativo ? "Você está no Pro" : "Você está no Grátis"}
          </h2>
          {p.ativo ? (
            <p className="mt-1">
              {p.emTeste ? "Teste grátis até " : p.cortesia ? "Liberado sem custo até " : "Ativo até "}
              <span className="tabular font-bold">{ate}</span>. Depois, sua conta volta para o Grátis: o que você já criou
              continua aqui para consultar.
            </p>
          ) : (
            <p className="mt-1">Pacientes, prontuário, agenda, financeiro e link de agendamento, sem prazo para acabar.</p>
          )}
          {p.podeTestar && (
            <Formulario acao={iniciarTeste} className="mt-4">
              <Enviar enviando="Começando…">Testar o Pro por {SITE.trialDays} dias</Enviar>
              <p className="mt-2 text-[15px]">Sem cartão e sem cobrança no fim.</p>
            </Formulario>
          )}
        </section>

        <Cartao titulo="O que o Pro tem hoje">
          <Recursos itens={TEM_HOJE} />
        </Cartao>

        <Cartao titulo="Assinatura" acao={<span className="tabular font-bold">{brl(SITE.proPrice)} por mês</span>}>
          <p>
            A assinatura ainda não está aberta. Se você quer continuar no Pro, registre seu interesse: isso não cobra nada e
            não muda seu plano.
          </p>
          <Formulario acao={registrarInteresse} className="mt-4">
            {interesse ? (
              <p className="rounded-controle bg-tinta-clara px-4 py-3">
                <span className="font-bold">
                  Interesse registrado em{" "}
                  <span className="tabular">{dataNumerica(noFuso(interesse.criado_em, eu.fuso).data)}</span>.
                </span>{" "}
                Nada foi cobrado.
              </p>
            ) : (
              <Enviar enviando="Registrando…">Quero assinar</Enviar>
            )}
          </Formulario>
          <p className="mt-3 text-[15px] text-ink-soft">
            Tem uma dúvida sobre o Pro?{" "}
            <Link href="/app/feedback?de=/app/plano" className="font-semibold underline">
              Fale com a gente pelo feedback
            </Link>
            .
          </p>
        </Cartao>

        <Cartao titulo="Ainda não existe no Pro">
          <Recursos itens={EM_BREVE} emBreve />
        </Cartao>
      </div>
    </div>
  );
}

function Recursos({ itens, emBreve = false }: { itens: { titulo: string; texto: string }[]; emBreve?: boolean }) {
  return (
    <ul className="divide-y divide-linha">
      {itens.map((r) => (
        <li key={r.titulo} className="flex items-start justify-between gap-3 py-3">
          <span>
            <span className="block font-semibold">{r.titulo}</span>
            <span className="block text-[15px] text-ink-soft">{r.texto}</span>
          </span>
          {emBreve && <EmBreve />}
        </li>
      ))}
    </ul>
  );
}
