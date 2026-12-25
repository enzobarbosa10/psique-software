"use server";

// Folgas: períodos em que ela não atende. Fecham os horários livres, sem mexer nas sessões já marcadas.
import { revalidatePath } from "next/cache";
import { perfil, sessao } from "@/lib/auth";
import { dataValida, hoje, horaValida, instante, somarDias } from "@/lib/datas";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";
import { texto } from "@/lib/formato";

function lerPeriodo(fd: FormData, fuso: string): { erro: string } | { inicio: Date; fim: Date } {
  const tipo = String(fd.get("tipo") ?? "");
  const data = String(fd.get("data") ?? "");
  const diaHoje = hoje(fuso);
  if (!dataValida(data)) return { erro: "Escolha o dia." };
  if (data > somarDias(diaHoje, 730)) return { erro: "Esse dia está muito longe. Confira o ano." };

  if (tipo === "horas") {
    const de = String(fd.get("inicio") ?? "");
    const ate = String(fd.get("fim") ?? "");
    if (!horaValida(de) || !horaValida(ate)) return { erro: "Escolha o horário de início e de fim." };
    if (ate <= de) return { erro: "O fim precisa ser depois do início." };
    return { inicio: instante(data, de, fuso), fim: instante(data, ate, fuso) };
  }

  let ultimo = data;
  if (tipo === "periodo") {
    ultimo = String(fd.get("ate") ?? "");
    if (!dataValida(ultimo)) return { erro: "Escolha o último dia." };
    if (ultimo < data) return { erro: "O último dia precisa ser depois do primeiro." };
    if (ultimo > somarDias(data, 366)) return { erro: "O período pode ter até um ano. Confira as datas." };
  } else if (tipo !== "dia") {
    return { erro: "Escolha o que bloquear." };
  }
  // Dias inteiros: da meia-noite do primeiro até a meia-noite depois do último
  return { inicio: instante(data, "00:00", fuso), fim: instante(somarDias(ultimo, 1), "00:00", fuso) };
}

export async function criarBloqueio(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const eu = await perfil();
  const p = lerPeriodo(fd, eu.fuso);
  if ("erro" in p) return falha(p.erro);
  if (p.fim.getTime() <= Date.now()) return falha("Esse período já passou. Escolha outro.");
  const inicio = p.inicio.toISOString();
  const fim = p.fim.toISOString();

  const { count: jaBloqueado, error: erroBusca } = await supabase
    .from("bloqueios")
    .select("id", { count: "exact", head: true })
    .lte("inicio", inicio)
    .gte("fim", fim);
  if (erroBusca) {
    console.error("folgas.conferir", erroBusca.code);
    return falha(ERRO_GERAL);
  }
  if (jaBloqueado) return falha("Esse período já está bloqueado. Veja na lista.");

  const { error } = await supabase.from("bloqueios").insert({ inicio, fim, motivo: texto(fd, "motivo", 120) || null });
  if (error) {
    console.error("folgas.criar", error.code);
    return falha(ERRO_GERAL);
  }
  revalidatePath("/app");
  revalidatePath("/app/folgas");

  const { count, error: erroSessoes } = await supabase
    .from("sessoes")
    .select("id", { count: "exact", head: true })
    .eq("status", "agendada")
    .lt("inicio", fim)
    .gt("fim", new Date(Math.max(p.inicio.getTime(), Date.now())).toISOString());
  if (erroSessoes) {
    console.error("folgas.sessoes", erroSessoes.code);
    return sucesso("Período bloqueado. Não deu para conferir se há sessões marcadas nele: veja na agenda.");
  }
  if (!count) return sucesso("Período bloqueado.");
  return sucesso(
    count === 1
      ? "Período bloqueado. Há 1 sessão marcada nele, e ela continua na agenda. Veja na lista."
      : `Período bloqueado. Há ${count} sessões marcadas nele, e elas continuam na agenda. Veja na lista.`,
  );
}

export async function removerBloqueio(id: string, _: Estado): Promise<Estado> {
  const { supabase } = await sessao();
  const { error } = await supabase.from("bloqueios").delete().eq("id", id);
  if (error) {
    console.error("folgas.remover", error.code);
    return falha("Não foi possível remover agora. Confira sua conexão e tente de novo.");
  }
  revalidatePath("/app");
  revalidatePath("/app/folgas");
  return sucesso("Bloqueio removido.");
}
