"use server";

// Ajustes da conta: perfil, padrões da sessão, horários de atendimento e link de agendamento.
import { revalidatePath } from "next/cache";
import { sessao } from "@/lib/auth";
import { FUSOS, horaValida, minutos } from "@/lib/datas";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";
import { lerValor, texto } from "@/lib/formato";

function atualizar() {
  revalidatePath("/app", "layout");
}

function inteiro(fd: FormData, campo: string, min: number, max: number) {
  const n = Number(fd.get(campo));
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

export async function salvarPerfil(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase, id } = await sessao();
  const nome = texto(fd, "nome", 120);
  if (!nome) return falha("Digite seu nome.");
  const { error } = await supabase
    .from("profissionais")
    .update({ nome, crp: texto(fd, "crp", 30) || null, apresentacao: texto(fd, "apresentacao", 600) || null })
    .eq("id", id);
  if (error) {
    console.error("ajustes.perfil", error.code);
    return falha(ERRO_GERAL);
  }
  atualizar();
  return sucesso("Perfil salvo.");
}

export async function salvarSessaoPadrao(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase, id } = await sessao();
  const duracao = inteiro(fd, "duracao_min", 15, 240);
  const intervalo = inteiro(fd, "intervalo_min", 0, 120);
  const valor = lerValor(fd.get("valor_padrao"));
  const fuso = String(fd.get("fuso") ?? "");

  if (duracao == null) return falha("A duração precisa ficar entre 15 e 240 minutos.");
  if (intervalo == null) return falha("O intervalo precisa ficar entre 0 e 120 minutos.");
  if (Number.isNaN(valor)) return falha("Confira o valor: use só números, como 150 ou 150,00.");
  if (!FUSOS.some((f) => f.valor === fuso)) return falha("Escolha o fuso horário.");

  const { error } = await supabase
    .from("profissionais")
    .update({ duracao_min: duracao, intervalo_min: intervalo, valor_padrao: valor, fuso })
    .eq("id", id);
  if (error) {
    console.error("ajustes.sessao", error.code);
    return falha(ERRO_GERAL);
  }
  atualizar();
  return sucesso("Padrões da sessão salvos.");
}

export async function salvarPix(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase, id } = await sessao();
  const chave = String(fd.get("chave_pix") ?? "").replace(/\s+/g, " ").trim();
  if (chave.length > 140)
    return falha("A chave Pix tem até 140 caracteres. Use a chave (CPF, CNPJ, celular, e-mail ou aleatória), não o código copia e cola.");

  const { error } = await supabase.from("profissionais").update({ chave_pix: chave || null }).eq("id", id);
  if (error) {
    console.error("ajustes.pix", error.code);
    return falha(ERRO_GERAL);
  }
  atualizar();
  return sucesso(chave ? "Chave Pix salva." : "Chave Pix removida.");
}

export async function adicionarHorario(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const dias = fd.getAll("dia").map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  const inicio = String(fd.get("inicio") ?? "");
  const fim = String(fd.get("fim") ?? "");

  if (!dias.length) return falha("Marque pelo menos um dia da semana.");
  if (!horaValida(inicio) || !horaValida(fim)) return falha("Escolha o horário de início e de fim.");
  if (minutos(fim) <= minutos(inicio)) return falha("O fim precisa ser depois do início.");

  // Não deixa dois períodos se sobreporem no mesmo dia
  const { data: existentes, error: erroExistentes } = await supabase
    .from("disponibilidade")
    .select("dia_semana, inicio, fim")
    .in("dia_semana", dias);
  if (erroExistentes) {
    console.error("ajustes.horario.ler", erroExistentes.code);
    return falha(ERRO_GERAL);
  }
  const sobrepoe = existentes.some(
    (e) => minutos(e.inicio) < minutos(fim) && minutos(e.fim) > minutos(inicio),
  );
  if (sobrepoe) return falha("Esse período se sobrepõe a outro já cadastrado num desses dias. Remova o outro antes ou escolha outro horário.");

  const { error } = await supabase.from("disponibilidade").insert(dias.map((dia_semana) => ({ dia_semana, inicio, fim })));
  if (error) {
    console.error("ajustes.horario", error.code);
    return falha(ERRO_GERAL);
  }
  atualizar();
  return sucesso("Horário adicionado.");
}

export async function removerHorario(id: number, _: Estado): Promise<Estado> {
  const { supabase } = await sessao();
  const { error } = await supabase.from("disponibilidade").delete().eq("id", id);
  if (error) {
    console.error("ajustes.remover", error.code);
    return falha(ERRO_GERAL);
  }
  atualizar();
  return sucesso("Horário removido.");
}

export async function salvarLink(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase, id } = await sessao();
  const slug = texto(fd, "slug", 60)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const antecedencia = inteiro(fd, "antecedencia_horas", 0, 336);
  const janela = inteiro(fd, "janela_dias", 1, 120);
  const modalidades = String(fd.get("modalidades") ?? "");

  if (slug.length < 3) return falha("O endereço precisa ter pelo menos 3 letras ou números.");
  if (antecedencia == null) return falha("A antecedência precisa ficar entre 0 e 336 horas (14 dias).");
  if (janela == null) return falha("A janela precisa ficar entre 1 e 120 dias.");
  if (!["presencial", "online", "ambas"].includes(modalidades)) return falha("Escolha a modalidade.");

  const { error } = await supabase
    .from("profissionais")
    .update({
      slug,
      link_ativo: fd.get("link_ativo") === "1",
      antecedencia_horas: antecedencia,
      janela_dias: janela,
      modalidades,
    })
    .eq("id", id);
  if (error?.code === "23505") return falha("Esse endereço já está em uso por outra pessoa. Tente outro.");
  if (error) {
    console.error("ajustes.link", error.code);
    return falha(ERRO_GERAL);
  }
  atualizar();
  revalidatePath(`/agendar/${slug}`);
  return sucesso("Link salvo.");
}
