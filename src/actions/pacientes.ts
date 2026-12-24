"use server";

// Cadastro e edição de pacientes. O RLS garante que cada conta só mexe nos próprios pacientes.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sessao } from "@/lib/auth";
import { dataValida } from "@/lib/datas";
import { ERRO_GERAL, falha, sucesso, type Estado } from "@/lib/estado";
import { lerValor, soDigitos, texto } from "@/lib/formato";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function lerPaciente(fd: FormData) {
  const nome = texto(fd, "nome", 120);
  const telefone = texto(fd, "telefone", 30);
  const email = texto(fd, "email", 254).toLowerCase();
  const nascimento = texto(fd, "nascimento", 10);
  const valor = lerValor(fd.get("valor_sessao"));

  if (!nome) return { erro: "Digite o nome do paciente." };
  if (telefone && soDigitos(telefone).length < 10) return { erro: "Confira o telefone: inclua o DDD, como (11) 98888-7777." };
  if (email && !EMAIL.test(email)) return { erro: "Confira o e-mail: ele precisa ser como nome@exemplo.com." };
  if (nascimento && !dataValida(nascimento)) return { erro: "Confira a data de nascimento." };
  if (Number.isNaN(valor)) return { erro: "Confira o valor da sessão: use só números, como 150 ou 150,00." };

  return {
    dados: {
      nome,
      telefone: telefone || null,
      email: email || null,
      nascimento: nascimento || null,
      contato_emergencia: texto(fd, "contato_emergencia", 200) || null,
      valor_sessao: valor,
      observacoes: texto(fd, "observacoes", 2000) || null,
    },
  };
}

export async function criarPaciente(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const lido = lerPaciente(fd);
  if (!lido.dados) return falha(lido.erro);

  const { data, error } = await supabase.from("pacientes").insert(lido.dados).select("id").single();
  if (error || !data) {
    console.error("pacientes.criar", error?.code);
    return falha(ERRO_GERAL);
  }
  revalidatePath("/app/pacientes");
  redirect(`/app/pacientes/${data.id}`);
}

export async function editarPaciente(id: string, _: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const lido = lerPaciente(fd);
  if (!lido.dados) return falha(lido.erro);

  const { error } = await supabase.from("pacientes").update(lido.dados).eq("id", id);
  if (error) {
    console.error("pacientes.editar", error.code);
    return falha(ERRO_GERAL);
  }
  revalidatePath("/app/pacientes");
  redirect(`/app/pacientes/${id}`);
}

export async function arquivarPaciente(id: string, ativo: boolean, _: Estado): Promise<Estado> {
  const { supabase } = await sessao();
  const { error } = await supabase.from("pacientes").update({ ativo }).eq("id", id);
  if (error) {
    console.error("pacientes.arquivar", error.code);
    return falha(ERRO_GERAL);
  }
  revalidatePath(`/app/pacientes/${id}`);
  revalidatePath("/app/pacientes");
  return sucesso(ativo ? "Paciente reativado." : "Paciente arquivado. O prontuário continua guardado.");
}
