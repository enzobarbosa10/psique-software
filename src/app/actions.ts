"use server";

// Lista de espera: valida o e-mail e grava no Supabase. A chave secreta nunca sai do servidor.

export type WaitlistState = { status: "idle" | "done" | "error"; email: string; message: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function joinWaitlist(_prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!email) return { status: "error", email, message: "Digite seu e-mail para entrar na lista." };
  if (email.length > 254 || !EMAIL.test(email))
    return { status: "error", email, message: "Confira o e-mail: ele precisa ser como nome@exemplo.com." };

  // Campo escondido: pessoas não veem, robôs preenchem. Finge sucesso e não grava.
  if (formData.get("site")) return { status: "done", email, message: "" };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const failed: WaitlistState = {
    status: "error",
    email,
    message: "Não conseguimos guardar seu e-mail agora. Tente de novo em alguns minutos.",
  };

  if (!url || !key) {
    console.error("Lista de espera: faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
    return failed;
  }

  try {
    const res = await fetch(`${url}/rest/v1/lista_de_espera?on_conflict=email`, {
      method: "POST",
      headers: {
        apikey: key,
        // Chaves antigas (JWT) também precisam ir no Authorization
        ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),
        "Content-Type": "application/json",
        // E-mail repetido não dá erro nem revela que já estava na lista
        Prefer: "resolution=ignore-duplicates,return=minimal",
      },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error(`Lista de espera: o Supabase respondeu ${res.status}.`);
      return failed;
    }
  } catch {
    console.error("Lista de espera: sem resposta do Supabase.");
    return failed;
  }
  return { status: "done", email, message: "" };
}
