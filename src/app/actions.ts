"use server";

// Lista de espera: valida o e-mail e grava no Supabase pela função entrar_na_lista,
// que só insere. Usa a chave pública: a lista não pode ser lida com ela.

export type WaitlistState = { status: "idle" | "done" | "error"; email: string; message: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function joinWaitlist(_prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!email) return { status: "error", email, message: "Digite seu e-mail para pedir o convite." };
  if (email.length > 254 || !EMAIL.test(email))
    return { status: "error", email, message: "Confira o e-mail: ele precisa ser como nome@exemplo.com." };

  // Campo escondido: pessoas não veem, robôs preenchem. Finge sucesso e não grava.
  if (formData.get("site")) return { status: "done", email, message: "" };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const failed: WaitlistState = {
    status: "error",
    email,
    message: "Não conseguimos guardar seu e-mail agora. Tente de novo em alguns minutos.",
  };

  if (!url || !key) {
    console.error("Lista de espera: faltam NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.");
    return failed;
  }

  try {
    const res = await fetch(`${url}/rest/v1/rpc/entrar_na_lista`, {
      method: "POST",
      headers: {
        apikey: key,
        // Chaves antigas (JWT) também precisam ir no Authorization
        ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),
        "Content-Type": "application/json",
      },
      // E-mail repetido não dá erro nem revela que já estava na lista
      body: JSON.stringify({ p_email: email }),
      signal: AbortSignal.timeout(8000),
    });
    // Teto de pedidos por hora, somando todo mundo: não diz nada sobre este e-mail
    if (res.status === 429)
      return {
        status: "error",
        email,
        message: "Muita gente está entrando na lista agora. Tente de novo daqui a uma hora.",
      };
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
