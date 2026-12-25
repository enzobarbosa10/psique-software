// Landing page (página de vendas) da Soleira: a semana como sala de espera.
import type { Metadata } from "next";
import Link from "next/link";
import { SITE, brl, whatsappLink } from "@/config/site";
import { features, patient, trust, faq, testimonials, type Feature } from "@/content/landing";
import { Chair } from "@/components/landing/chair";
import { Faq } from "@/components/landing/faq";
import { Journey } from "@/components/landing/journey";
import { MobileMenu } from "@/components/landing/mobile-menu";
import { WaitingRoom } from "@/components/landing/waiting-room";
import { WhatsAppFab } from "@/components/landing/whatsapp-fab";
import { SectionTitle, Signup, StatusTag, buttonClass } from "@/components/landing/ui";
import { Medicao } from "@/components/medicao";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const nav = [
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#sigilo", label: "Sigilo" },
  { href: "#planos", label: "Planos" },
  { href: "#duvidas", label: "Dúvidas" },
];

const shell = "mx-auto max-w-[1440px] px-5 sm:px-14";

export default function Home() {
  const whatsapp = whatsappLink();
  const mobileNav = [
    ...nav,
    { href: "#lista", label: "Pedir convite" },
    ...(whatsapp ? [{ href: whatsapp, label: "Falar no WhatsApp", external: true }] : []),
  ];
  const freeFeatures = features.filter((f) => f.plan === "free");
  const proFeatures = features.filter((f) => f.plan === "pro");

  return (
    <>
      {process.env.VERCEL_ENV === "production" && <Medicao />}
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-controle focus:bg-white focus:px-4 focus:py-2"
      >
        Pular para o conteúdo
      </a>

      <header className="relative z-40">
        <div className={`${shell} flex h-[72px] items-center gap-4 md:gap-6 lg:h-[88px] lg:gap-9`}>
          <Link href="/" translate="no" className="mr-auto font-display text-[30px] font-extrabold tracking-[-0.03em]">
            {SITE.name}
          </Link>
          <nav aria-label="Principal" className="hidden md:block">
            <ul className="flex gap-6 whitespace-nowrap text-[17px] font-semibold lg:gap-9">
              {nav.map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="py-3 decoration-2 hover:underline">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-controle bg-ink px-5 text-[17px] font-bold text-white transition-colors duration-150 hover:bg-tinta"
          >
            Entrar
          </Link>
          <MobileMenu items={mobileNav} />
        </div>
      </header>

      <main id="conteudo">
        <div id="inicio">
          <section className={`${shell} pb-8 pt-3 lg:pb-9`}>
            <h1 className="max-w-[1240px] text-balance font-display text-[clamp(2.75rem,6.1vw,5.5rem)] font-extrabold leading-[0.96] tracking-[-0.03em]">
              {/* Cada frase começa na própria linha */}
              {SITE.headline.split(/(?<=\.) /).map((phrase) => (
                <span key={phrase} className="block">
                  {phrase}{" "}
                </span>
              ))}
            </h1>
            <div className="mt-6 grid gap-6 lg:mt-7 lg:grid-cols-[5fr_8fr] lg:gap-11">
              <p className="max-w-[46ch] text-pretty text-lg leading-normal lg:text-xl">
                Agenda, prontuário e financeiro para psicólogas. Já funciona, com entrada por convite, e o essencial é
                grátis para sempre.
              </p>
              <Signup />
            </div>
          </section>
          <WaitingRoom />
        </div>

        <section aria-labelledby="como-funciona" className="bg-piso pb-14 pt-16 lg:pb-20 lg:pt-28">
          <div className={shell}>
            <SectionTitle id="como-funciona">Uma sessão, do link ao pagamento</SectionTitle>
            <p className="mt-4 max-w-[56ch] text-lg leading-relaxed text-ink-soft">
              Como é uma terça-feira às 14:00 com a {SITE.name}. Nomes, horários e valores são de exemplo.
            </p>
            <Journey />
          </div>
        </section>

        <section aria-labelledby="paciente">
          <div className={`${shell} py-20 lg:py-32`}>
            <SectionTitle id="paciente">Para o paciente, é só abrir um link</SectionTitle>
            <ul className="mt-10 grid gap-x-12 md:grid-cols-2 lg:mt-14">
              {patient.map((p) => (
                <li key={p.title} className="border-t-2 border-ink py-7">
                  <h3 className="font-display text-2xl font-bold leading-tight">{p.title}</h3>
                  <p className="mb-4 mt-2 max-w-[48ch] text-lg leading-relaxed text-ink-soft">{p.text}</p>
                  <StatusTag available={p.available} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="sigilo" className="overflow-hidden bg-tinta text-white">
          <div className={`${shell} grid gap-x-12 lg:grid-cols-[8fr_4fr]`}>
            <div className="pb-12 pt-20 lg:pb-32 lg:pt-32">
              <SectionTitle id="sigilo">Sigilo é parte do seu trabalho. E do nosso.</SectionTitle>
              <ul className="mt-12 grid gap-x-12 gap-y-9 sm:grid-cols-2">
                {trust.map((t) => (
                  <li key={t.title}>
                    <h3 className="font-display text-2xl font-bold">{t.title}</h3>
                    <p className="mt-2 max-w-[44ch] text-[17px] leading-relaxed text-tinta-clara">{t.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <Door />
          </div>
          <div aria-hidden className="h-6 bg-piso lg:h-10" />
        </section>

        <section aria-labelledby="planos">
          <div className={`${shell} pb-12 pt-20 lg:pb-16 lg:pt-32`}>
            <SectionTitle id="planos">Dois planos. Um deles custa zero.</SectionTitle>
            <p className="mt-4 max-w-[56ch] text-lg leading-relaxed text-ink-soft">
              O que está marcado como Pronto já funciona para quem tem convite. O que está como Em breve ainda não existe em
              nenhum plano.
            </p>
          </div>
          <div className="grid lg:grid-cols-[7fr_5fr]">
            <Plan
              className="bg-gratis lg:pl-[max(3.5rem,calc((100vw-1440px)/2+3.5rem))]"
              name="Grátis"
              price={brl(0)}
              terms="Para sempre, sem cartão de crédito."
              features={freeFeatures}
              big
            />
            <Plan
              className="bg-ocupada lg:pr-[max(3.5rem,calc((100vw-1440px)/2+3.5rem))]"
              name="Pro"
              price={brl(SITE.proPrice)}
              per="por mês"
              terms={`Preço previsto: ainda não dá para assinar. Quem tem conta testa por ${SITE.trialDays} dias, sem cartão e sem cobrança no fim.`}
              features={proFeatures}
            />
          </div>
        </section>

        {/* Só aparece quando houver depoimentos reais em src/content/landing.ts */}
        {testimonials.length > 0 && (
          <section aria-labelledby="depoimentos" className={`${shell} pt-20 lg:pt-32`}>
            <SectionTitle id="depoimentos">Quem usa, conta</SectionTitle>
            <ul className="mt-10 grid gap-10 md:grid-cols-2">
              {testimonials.map((t) => (
                <li key={t.author}>
                  <blockquote className="font-display text-2xl font-medium leading-snug">{t.text}</blockquote>
                  <p className="mt-4 font-semibold">{t.author}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="duvidas" className={`${shell} grid gap-10 py-20 lg:grid-cols-[4fr_8fr] lg:py-32`}>
          <div>
            <SectionTitle id="duvidas">Dúvidas</SectionTitle>
            {whatsapp && (
              <p className="mt-4 text-lg">
                Não achou sua pergunta?{" "}
                <a href={whatsapp} className="font-semibold underline" target="_blank" rel="noopener noreferrer">
                  Fale com a gente no WhatsApp
                </a>
                .
              </p>
            )}
          </div>
          <Faq items={faq} />
        </section>

        <section aria-labelledby="lista">
          <div className={`${shell} relative z-10 lg:pr-[420px]`}>
            <SectionTitle id="lista">
              Tem uma cadeira vazia para você
            </SectionTitle>
            <p className="mb-7 mt-4 max-w-[48ch] text-lg leading-relaxed">
              Deixe seu e-mail e avisamos quando chegar a sua vez. Com o acesso, é só definir seus horários e mandar o link
              para o primeiro paciente.
            </p>
            <Signup />
          </div>
          <div className="sala mt-10 [--barra:0.55] [--cadeira:170px] lg:-mt-60 lg:[--barra:0.98] lg:[--cadeira:290px]">
            <div className={shell}>
              <Chair free className="mx-auto w-(--cadeira) lg:mr-0" />
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-piso pb-24 pt-6 sm:pb-10">
        <div className={`${shell} flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`}>
          <p>
            © <CurrentYear /> {SITE.name}. Feita para psicólogas no Brasil.
          </p>
          <ul className="flex gap-7 font-semibold">
            <li><Link href="/privacidade" className="inline-block py-2.5 hover:underline">Privacidade</Link></li>
            <li><Link href="/termos" className="inline-block py-2.5 hover:underline">Termos</Link></li>
            {SITE.contactEmail && (
              <li><a href={`mailto:${SITE.contactEmail}`} className="inline-block py-2 hover:underline">Contato</a></li>
            )}
          </ul>
        </div>
      </footer>

      {whatsapp && <WhatsAppFab href={whatsapp} />}
    </>
  );
}

type PlanProps = {
  name: string;
  price: string;
  per?: string;
  terms: string;
  features: Feature[];
  big?: boolean;
  className: string;
};

function Plan({ name, price, per, terms, features: items, big, className }: PlanProps) {
  return (
    <article className={`px-5 py-12 sm:px-14 lg:py-16 ${className}`}>
      <h3 className="font-display text-3xl font-bold">{name}</h3>
      <p className="mt-2 flex flex-wrap items-end gap-x-3">
        <span
          className={`tabular font-display font-extrabold leading-[0.9] tracking-[-0.04em] ${
            big ? "text-[clamp(6rem,15vw,13rem)]" : "text-[clamp(4.5rem,8vw,7rem)]"
          }`}
        >
          {price}
        </span>
        {per && <span className="pb-2 text-xl font-semibold">{per}</span>}
      </p>
      <p className="mt-5 max-w-[40ch] text-lg font-semibold">{terms}</p>
      <ul className={`mt-9 grid gap-x-10 gap-y-6 ${big ? "sm:grid-cols-2" : ""}`}>
        {items.map((f) => (
          <li key={f.id}>
            <h4 className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-display text-xl font-bold leading-tight">
              {f.title} <StatusTag available={f.available} />
            </h4>
            <p className="mt-1.5 max-w-[44ch] text-[17px] leading-normal">{f.text}</p>
          </li>
        ))}
      </ul>
      {big && (
        <a href="#lista" className={`${buttonClass} mt-10 w-full sm:w-auto`}>
          Pedir convite
        </a>
      )}
    </article>
  );
}

// Porta fechada do consultório, com a plaquinha na maçaneta
function Door() {
  return (
    <svg aria-hidden viewBox="0 0 320 560" className="mx-auto block w-48 self-end sm:w-60 lg:w-full lg:max-w-[340px]">
      <path d="M0 560V16Q0 0 16 0H304Q320 0 320 16V560Z" className="fill-parede" />
      <rect x="24" y="24" width="272" height="536" className="fill-livre" />
      <rect x="58" y="62" width="204" height="170" rx="6" className="fill-ink opacity-15" />
      <rect x="58" y="372" width="204" height="150" rx="6" className="fill-ink opacity-15" />
      <path d="M228 304 176 340M228 304 268 340" className="stroke-ink" strokeWidth="4" />
      <circle cx="246" cy="298" r="17" className="fill-gratis" />
      <g transform="rotate(-3 200 360)">
        <rect x="120" y="336" width="164" height="60" rx="8" className="fill-white" />
        <text x="202" y="375" textAnchor="middle" className="fill-ink font-display text-[28px] font-bold">Em sessão</text>
      </g>
    </svg>
  );
}

// Ano do rodapé, calculado no build e guardado em cache
async function CurrentYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}
