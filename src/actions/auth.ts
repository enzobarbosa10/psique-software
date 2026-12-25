"use server";

// Entrar com usuário e senha, trocar senha, sair. Tudo pelo Supabase Auth.
// As contas são criadas só por quem administra o sistema (npm run acesso), não há cadastro aberto.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sessao } from "@/lib/auth";
import { falha, sucesso, type Estado } from "@/lib/estado";
import { destinoSeguro } from "@/lib/seguranca";
import { emailDoUsuario, normalizarUsuario, USUARIO_VALIDO } from "@/lib/usuario";

// Uma resposta só para senha errada, usuário que não existe, conta suspensa ou não confirmada:
// a tela não pode revelar quem tem conta.
const NAO_CONFERE = "Usuário ou senha não conferem.";
const RECUSAS = ["invalid_credentials", "user_not_found", "user_banned", "email_not_confirmed"];

export async function entrar(_: Estado, fd: FormData): Promise<Estado> {
  const usuario = normalizarUsuario(String(fd.get("usuario") ?? "").slice(0, 60));
  const senha = String(fd.get("senha") ?? "");
  if (!usuario || !senha) return falha("Preencha o usuário e a senha.");
  // Usuário fora do formato não existe: mesma resposta de senha errada
  if (!USUARIO_VALIDO.test(usuario)) return falha(NAO_CONFERE);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: emailDoUsuario(usuario), password: senha });
  if (error) {
    if (error.code && RECUSAS.includes(error.code)) return falha(NAO_CONFERE);
    if (error.status === 429) return falha("Muitas tentativas seguidas. Espere alguns minutos e tente de novo.");
    console.error("auth.entrar", error.code, error.status);
    return falha("Não conseguimos entrar agora. Tente de novo em instantes.");
  }
  redirect(destinoSeguro(fd.get("voltar")));
}

export async function novaSenha(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await sessao();
  const senha = String(fd.get("senha") ?? "");
  if (senha.length < 8) return falha("A senha precisa ter pelo menos 8 caracteres.");
  if (senha !== String(fd.get("confirmar") ?? "")) return falha("As duas senhas não são iguais.");
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) {
    if (error.code === "same_password") return falha("A nova senha precisa ser diferente da atual.");
    if (error.code === "weak_password") return falha("Escolha uma senha mais difícil de adivinhar.");
    if (error.code === "reauthentication_needed") {
      return falha("Por segurança, saia do sistema, entre de novo e troque a senha em seguida.");
    }
    console.error("auth.novaSenha", error.code, error.status);
    return falha("Não conseguimos confirmar a troca da senha. Tente de novo em instantes.");
  }
  return sucesso("Senha trocada.");
}

export async function sair() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  // Sem resposta do Supabase, sai pelo menos deste aparelho em vez de continuar com a sessão aberta
  if (error) await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
