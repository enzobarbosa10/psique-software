"use client";

// Mantém a agenda em dia enquanto está aberta: a sessão que o paciente marca pelo link
// aparece sem precisar recarregar. Só consulta com a tela visível.
import { startTransition, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const INTERVALO_MS = 30_000;
// Voltar para a aba dispara mais de um evento; um pedido basta
const MINIMO_MS = 2_000;

export function AtualizarSozinha() {
  const router = useRouter();
  const ultima = useRef(0);

  useEffect(() => {
    function atualizar() {
      if (document.visibilityState !== "visible" || Date.now() - ultima.current < MINIMO_MS) return;
      ultima.current = Date.now();
      startTransition(() => router.refresh());
    }
    // Na primeira vez os dados acabaram de chegar; ao voltar de outra tela do sistema, busca de novo
    if (ultima.current) atualizar();
    else ultima.current = Date.now();

    const relogio = setInterval(atualizar, INTERVALO_MS);
    document.addEventListener("visibilitychange", atualizar);
    window.addEventListener("focus", atualizar);
    window.addEventListener("online", atualizar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", atualizar);
      window.removeEventListener("focus", atualizar);
      window.removeEventListener("online", atualizar);
    };
  }, [router]);

  return null;
}
