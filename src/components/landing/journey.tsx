// Uma sessão do link ao pagamento: cada passo mostra a peça do produto que cuida dele.
import { journey } from "@/content/landing";
import { brl } from "@/config/site";
import { Chair } from "@/components/landing/chair";
import { StatusTag } from "@/components/landing/ui";

type StepId = (typeof journey)[number]["id"];

function Piece({ id }: { id: StepId }) {
  if (id === "link")
    return (
      <div className="rounded-2xl bg-white p-5">
        <p className="font-bold">Escolha um horário para terça</p>
        <ul className="mt-4 grid grid-cols-3 gap-2 text-center font-display text-xl font-bold">
          <li className="rounded-controle border-2 border-ink py-3">11:00</li>
          <li className="rounded-controle border-2 border-ink bg-livre py-3">14:00</li>
          <li className="rounded-controle border-2 border-ink py-3">17:00</li>
        </ul>
      </div>
    );
  if (id === "agenda")
    return (
      <table className="w-full rounded-2xl bg-white text-left">
        <caption className="sr-only">Terça-feira na agenda, exemplo</caption>
        <tbody className="[&_td]:py-3 [&_td]:pr-5 [&_th]:w-24 [&_th]:py-3 [&_th]:pl-5 [&_th]:font-display [&_th]:text-xl">
          <tr>
            <th scope="row">10:00</th>
            <td>Paciente B.</td>
          </tr>
          <tr className="bg-ocupada">
            <th scope="row">14:00</th>
            <td className="font-bold">Paciente A., marcou pelo link</td>
          </tr>
          <tr>
            <th scope="row">15:00</th>
            <td>Paciente C.</td>
          </tr>
        </tbody>
      </table>
    );
  if (id === "sala")
    return (
      <div aria-hidden className="flex justify-center gap-10 overflow-hidden rounded-2xl bg-tinta px-6 pt-8">
        <Chair free className="w-24" />
        <Chair free={false} className="w-24" />
      </div>
    );
  if (id === "prontuario")
    return (
      <div className="rounded-2xl bg-white p-5">
        <p className="font-bold">Paciente A., sessão 12</p>
        <p className="sr-only">Texto do registro coberto por sigilo.</p>
        <div aria-hidden className="mt-4 space-y-2.5">
          {["w-full", "w-11/12", "w-full", "w-7/12"].map((w, i) => (
            <div key={i} className={`h-4 rounded-sm bg-ink ${w}`} />
          ))}
        </div>
      </div>
    );
  return (
    <dl className="rounded-2xl bg-white p-5">
      <div className="flex items-baseline justify-between gap-4">
        <dt>Paciente A., sessão de terça</dt>
        <dd className="font-bold">Pago</dd>
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <dt>Recebido no mês</dt>
        <dd className="tabular font-display text-4xl font-extrabold tracking-[-0.03em]">{brl(3600)}</dd>
      </div>
    </dl>
  );
}

export function Journey() {
  return (
    <ol className="mt-12 lg:mt-16">
      {journey.map((step) => (
        <li
          key={step.id}
          className="grid gap-x-8 gap-y-4 border-t-2 border-ink py-8 md:grid-cols-12 md:py-10"
        >
          <p className="tabular font-display text-2xl font-bold md:col-span-2 lg:text-[28px] lg:leading-8">{step.when}</p>
          <div className="md:col-span-5">
            <h3 className="text-balance font-display text-[28px] font-bold leading-[1.1] tracking-[-0.02em] lg:text-4xl">
              {step.title}
            </h3>
            <p className="mt-3 max-w-[46ch] text-lg leading-relaxed text-ink-soft">{step.text}</p>
            <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[17px] font-semibold">
              <StatusTag available={!step.soon} />
              {step.soon}
            </p>
          </div>
          <div className="md:col-span-5">
            <Piece id={step.id} />
          </div>
        </li>
      ))}
    </ol>
  );
}
