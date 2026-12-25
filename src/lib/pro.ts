import "server-only";
// Plano da conta. As telas usam isto para explicar o Pro; quem barra de verdade é o RLS no banco.
import { cache } from "react";
import { sessao } from "@/lib/auth";
import { agoraMs } from "@/lib/datas";
import { ERRO_GERAL } from "@/lib/estado";

export const plano = cache(async () => {
  const { supabase, id } = await sessao();
  const { data, error } = await supabase
    .from("assinaturas")
    .select("pro_ate, origem, teste_em")
    .eq("profissional_id", id)
    .maybeSingle();
  if (error) console.error("plano.ler", error.code);
  const ativo = !!data && new Date(data.pro_ate).getTime() > agoraMs();
  return {
    // A leitura falhou: não dá para afirmar que a conta está no Grátis
    erro: !!error,
    ativo,
    emTeste: ativo && data.origem === "teste",
    cortesia: ativo && data.origem === "cortesia",
    ate: data?.pro_ate ?? null,
    podeTestar: !error && !ativo && !data?.teste_em,
  };
});

// Fase e data do último aviso de fim do plano que ela fechou
export const COOKIE_AVISO = "aviso_plano";

export const ERRO_PRO = "Isso faz parte do Pro, e seu plano atual é o Grátis. Veja em Ajustes, no cartão Plano.";

// Motivo para não criar nem editar agora, ou null quando o Pro está valendo
export async function semPro() {
  const { ativo, erro } = await plano();
  return erro ? ERRO_GERAL : ativo ? null : ERRO_PRO;
}

// O banco recusa (42501) quando o Pro venceu entre abrir a tela e salvar
export const semPermissao = (codigo: string | undefined) => codigo === "42501";
