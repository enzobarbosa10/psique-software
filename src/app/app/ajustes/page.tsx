// Ajustes: perfil, padrões da sessão, horários de atendimento, link de agendamento e conta.
import Link from "next/link";
import { usuarioDoEmail } from "@/lib/usuario";
import { ExternalLink, Trash2 } from "lucide-react";
import { adicionarHorario, removerHorario, salvarLink, salvarPerfil, salvarPix, salvarSessaoPadrao } from "@/actions/ajustes";
import { sair } from "@/actions/auth";
import { Copiar } from "@/components/app/copiar";
import { Enviar, Formulario } from "@/components/app/formulario";
import { Cabecalho, Campo, CampoEscolha, CampoTexto, Cartao, EmBreve, botao } from "@/components/app/ui";
import { SITE_URL } from "@/config/site";
import { perfil, sessao } from "@/lib/auth";
import { FUSOS } from "@/lib/datas";
import { valorCampo } from "@/lib/formato";
import { plano } from "@/lib/pro";

export const metadata = { title: "Ajustes" };

// Segunda primeiro, como a agenda
const DIAS = [
  { n: 1, nome: "Segunda" },
  { n: 2, nome: "Terça" },
  { n: 3, nome: "Quarta" },
  { n: 4, nome: "Quinta" },
  { n: 5, nome: "Sexta" },
  { n: 6, nome: "Sábado" },
  { n: 0, nome: "Domingo" },
];

const EM_BREVE = [
  { titulo: "Cobrança por Pix e cartão", texto: "Link de pagamento para o paciente e baixa automática." },
  { titulo: "WhatsApp automático", texto: "Confirmação e lembrete da sessão enviados sozinhos." },
  { titulo: "Sala virtual", texto: "Atendimento por vídeo pelo navegador, sem instalar nada." },
  { titulo: "E-mails de confirmação", texto: "Aviso por e-mail quando alguém marca pelo seu link." },
];

export default async function Page() {
  const { supabase, email } = await sessao();
  const eu = await perfil();
  const { ativo: proAtivo, emTeste, erro: erroPlano } = await plano();
  const { data: horarios, error } = await supabase.from("disponibilidade").select("id, dia_semana, inicio, fim").order("inicio");
  if (error) throw new Error("Não foi possível carregar os ajustes.");
  const link = `${SITE_URL}/agendar/${eu.slug}`;

  return (
    <>
      <Cabecalho titulo="Ajustes" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <Cartao titulo="Horários de atendimento" id="horarios">
            <p className="mb-4 text-[15px] text-ink-soft">
              Viram os horários livres da agenda e do seu link. Sessões de {eu.duracao_min} min com {eu.intervalo_min} min
              de intervalo.
            </p>
            <ul className="mb-5 divide-y divide-linha rounded-controle border border-linha">
              {DIAS.map((d) => {
                const doDia = horarios.filter((h) => h.dia_semana === d.n);
                return (
                  <li key={d.n} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
                    <span className="w-20 font-semibold">{d.nome}</span>
                    {doDia.length === 0 ? (
                      <span className="text-[15px] text-ink-soft">Sem atendimento</span>
                    ) : (
                      <div className="flex flex-1 flex-wrap gap-x-1.5 gap-y-3">
                        {doDia.map((h) => (
                          <Formulario key={h.id} acao={removerHorario.bind(null, h.id)} className="inline-flex">
                            <span className="tabular inline-flex items-center gap-1 rounded-full bg-tinta-clara py-0.5 pl-3 pr-1 text-[15px] font-semibold">
                              {h.inicio.slice(0, 5)} às {h.fim.slice(0, 5)}
                              <RemoverHorario rotulo={`Remover ${d.nome} ${h.inicio.slice(0, 5)} às ${h.fim.slice(0, 5)}`} />
                            </span>
                          </Formulario>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <Formulario acao={adicionarHorario} className="rounded-controle bg-parede p-3 sm:p-4">
              <fieldset>
                <legend className="mb-2 text-[15px] font-semibold">Adicionar período</legend>
                <div className="flex flex-wrap gap-1.5">
                  {DIAS.map((d) => (
                    <label
                      key={d.n}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-controle border-2 border-linha bg-white px-3 text-[15px] font-semibold has-checked:border-ink has-checked:bg-ink has-checked:text-white"
                    >
                      <input type="checkbox" name="dia" value={d.n} className="sr-only" />
                      {d.nome.slice(0, 3)}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Campo rotulo="Das" name="inicio" type="time" required defaultValue="08:00" step={300} />
                <Campo rotulo="Até" name="fim" type="time" required defaultValue="12:00" step={300} />
              </div>
              <Enviar className="mt-3" enviando="Adicionando…">
                Adicionar
              </Enviar>
            </Formulario>
            <p className="mb-2 mt-5 text-[15px] text-ink-soft">Vai viajar ou parar um dia? Feche esse período sem mexer na semana.</p>
            <Link href="/app/folgas" className={botao.secundario}>
              Folgas e bloqueios
            </Link>
          </Cartao>

          <Cartao titulo="Link de agendamento" id="link">
            <p className="mb-3 text-[15px] text-ink-soft">
              O paciente vê só os horários livres, escolhe um e deixa nome e telefone. A sessão cai na sua agenda. Ninguém vê
              quem mais você atende.
            </p>
            {eu.link_ativo && (
              <div className="mb-4 rounded-controle bg-parede p-3">
                <p className="break-all font-semibold">{link}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Copiar texto={link} />
                  <Link href={`/agendar/${eu.slug}`} target="_blank" className={botao.secundario}>
                    <ExternalLink aria-hidden className="size-[18px]" /> Abrir
                  </Link>
                </div>
              </div>
            )}
            <Formulario acao={salvarLink} className="space-y-4">
              <label className="flex min-h-12 items-center gap-3 rounded-controle border-2 border-linha px-3 font-semibold has-checked:border-ink">
                <input type="checkbox" name="link_ativo" value="1" defaultChecked={eu.link_ativo} className="size-5 accent-ink" />
                Link ativo: pacientes podem marcar sozinhos
              </label>
              <Campo
                key={eu.slug}
                rotulo="Endereço"
                name="slug"
                required
                maxLength={60}
                defaultValue={eu.slug}
                autoComplete="off"
                spellCheck={false}
                dica={`${SITE_URL.replace(/^https?:\/\//, "")}/agendar/seu-nome`}
              />
              <div className="grid grid-cols-2 gap-4">
                <Campo
                  rotulo="Antecedência (horas)"
                  name="antecedencia_horas"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={336}
                  defaultValue={eu.antecedencia_horas}
                  dica="Mínimo antes da sessão."
                />
                <Campo
                  rotulo="Até quantos dias"
                  name="janela_dias"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={120}
                  defaultValue={eu.janela_dias}
                  dica="Quanto à frente dá para marcar."
                />
              </div>
              <CampoEscolha rotulo="Modalidade oferecida" name="modalidades" defaultValue={eu.modalidades}>
                <option value="ambas">Presencial e online</option>
                <option value="presencial">Só presencial</option>
                <option value="online">Só online</option>
              </CampoEscolha>
              <Enviar>Salvar link</Enviar>
            </Formulario>
          </Cartao>
        </div>

        <div className="space-y-4">
          <Cartao titulo="Plano" acao={<span className="font-bold">{erroPlano ? "Não foi possível conferir" : proAtivo ? (emTeste ? "Pro, em teste" : "Pro") : "Grátis"}</span>}>
            <div className="flex flex-wrap gap-2">
              <Link href="/app/plano" className={botao.secundario}>
                Ver plano
              </Link>
              <Link href="/app/modelos" className={botao.secundario}>
                Modelos de documentos e formulários
              </Link>
            </div>
          </Cartao>

          <Cartao titulo="Seu perfil" id="perfil">
            <Formulario acao={salvarPerfil} className="space-y-4">
              <Campo rotulo="Nome" name="nome" required maxLength={120} defaultValue={eu.nome} autoComplete="name" />
              <Campo rotulo="CRP" name="crp" maxLength={30} defaultValue={eu.crp ?? ""} placeholder="06/123456" autoComplete="off" />
              <CampoTexto
                rotulo="Apresentação"
                name="apresentacao"
                rows={3}
                maxLength={600}
                defaultValue={eu.apresentacao ?? ""}
                dica="Aparece no seu link de agendamento. Ex.: abordagem, público que atende, endereço do consultório."
              />
              <Enviar>Salvar perfil</Enviar>
            </Formulario>
          </Cartao>

          <Cartao titulo="Sessão padrão" id="sessao">
            <Formulario acao={salvarSessaoPadrao} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Campo rotulo="Duração (min)" name="duracao_min" type="number" inputMode="numeric" min={15} max={240} defaultValue={eu.duracao_min} />
                <Campo
                  rotulo="Intervalo (min)"
                  name="intervalo_min"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={120}
                  defaultValue={eu.intervalo_min}
                  dica="Entre uma sessão e outra."
                />
              </div>
              <Campo
                rotulo="Valor padrão (R$)"
                name="valor_padrao"
                inputMode="decimal"
                defaultValue={valorCampo(eu.valor_padrao)}
                placeholder="150,00"
                dica="Usado quando o paciente não tem valor próprio."
              />
              <CampoEscolha rotulo="Fuso horário" name="fuso" defaultValue={eu.fuso}>
                {FUSOS.map((f) => (
                  <option key={f.valor} value={f.valor}>
                    {f.rotulo}
                  </option>
                ))}
              </CampoEscolha>
              <Enviar>Salvar padrões</Enviar>
            </Formulario>
          </Cartao>

          <Cartao titulo="Pix para receber" id="pix">
            <Formulario acao={salvarPix} className="space-y-4">
              <Campo
                rotulo="Chave Pix"
                name="chave_pix"
                defaultValue={eu.chave_pix ?? ""}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                dica="Entra no texto do botão Cobrar, no Financeiro. O paciente paga direto a você, e o pagamento é registrado por você. Deixe em branco para remover."
              />
              <Enviar>Salvar chave Pix</Enviar>
            </Formulario>
          </Cartao>

          <Cartao titulo="Em breve">
            <ul className="divide-y divide-linha">
              {EM_BREVE.map((r) => (
                <li key={r.titulo} className="flex items-start justify-between gap-3 py-3">
                  <span>
                    <span className="block font-semibold">{r.titulo}</span>
                    <span className="block text-[15px] text-ink-soft">{r.texto}</span>
                  </span>
                  <EmBreve />
                </li>
              ))}
            </ul>
          </Cartao>

          <Cartao titulo="Conta">
            <p className="break-all text-ink-soft">
              Entrou como <span className="font-semibold text-ink">{usuarioDoEmail(email)}</span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/app/nova-senha" className={botao.secundario}>
                Trocar senha
              </Link>
              <Link href="/app/dados" className={botao.secundario}>
                Seus dados
              </Link>
              <form action={sair}>
                <button type="submit" className={botao.secundario}>
                  Sair
                </button>
              </form>
            </div>
            <p className="mt-4 text-sm text-ink-soft">
              Para excluir a conta e os dados,{" "}
              <Link href="/app/feedback?de=/app/ajustes" className="font-semibold underline">
                peça pelo feedback
              </Link>
              .
            </p>
          </Cartao>
        </div>
      </div>
    </>
  );
}

function RemoverHorario({ rotulo }: { rotulo: string }) {
  return (
    <button
      type="submit"
      aria-label={rotulo}
      className="relative inline-flex size-8 items-center justify-center rounded-full after:absolute after:-inset-1.5 text-ink-soft hover:bg-white hover:text-[#8c1d15]"
    >
      <Trash2 aria-hidden className="size-4" />
    </button>
  );
}
