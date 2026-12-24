"use server";

// Entrar com usuário e senha, trocar senha, sair. Tudo pelo Supabase Auth.
// As contas são criadas só por quem administra o sistema (npm run acesso), não há cadastro aberto.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { falha, sucesso, type Estado } from "@/lib/estado";
import { DOMINIO_ANTIGO, emailDoUsuario, normalizarUsuario, USUARIO_VALIDO } from "@/lib/usuario";

// Só aceita voltar para uma página do próprio sistema
function destinoSeguro(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  return s.startsWith("/app") && !s.startsWith("//") ? s : "/app";
}

export async function entrar(_: Estado, fd: FormData): Promise<Estado> {
  const usuario = normalizarUsuario(String(fd.get("usuario") ?? "").slice(0, 60));
  const senha = String(fd.get("senha") ?? "");
  if (!usuario || !senha) return falha("Preencha o usuário e a senha.");
  // Usuário fora do formato não existe: mesma resposta de senha errada
  if (!USUARIO_VALIDO.test(usuario)) return falha("Usuário ou senha não conferem.");

  const supabase = await createClient();
  let { error } = await supabase.auth.signInWithPassword({ email: emailDoUsuario(usuario), password: senha });
  // Conta ainda não migrada para o domínio novo (ver src/lib/usuario.ts)
  if (error?.code === "invalid_credentials") {
    ({ error } = await supabase.auth.signInWithPassword({ email: emailDoUsuario(usuario, DOMINIO_ANTIGO), password: senha }));
  }
  if (error) {
    if (error.code === "invalid_credentials") return falha("Usuário ou senha não conferem.");
    if (error.status === 429) return falha("Muitas tentativas seguidas. Espere alguns minutos e tente de novo.");
    console.error("auth.entrar", error.code, error.status);
    return falha("Não conseguimos entrar agora. Tente de novo em instantes.");
  }
  redirect(destinoSeguro(fd.get("voltar")));
}

export async function novaSenha(_: Estado, fd: FormData): Promise<Estado> {
  const senha = String(fd.get("senha") ?? "");
  if (senha.length < 8) return falha("A senha precisa ter pelo menos 8 caracteres.");
  if (senha !== String(fd.get("confirmar") ?? "")) return falha("As duas senhas não são iguais.");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) {
    if (error.code === "same_password") return falha("A nova senha precisa ser diferente da atual.");
    if (error.code === "weak_password") return falha("Escolha uma senha mais difícil de adivinhar.");
    return falha("Não conseguimos trocar a senha. Peça um novo link e tente de novo.");
  }
  return sucesso("Senha trocada.");
}

export async function sair() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
