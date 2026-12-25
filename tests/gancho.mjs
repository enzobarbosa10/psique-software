// Ensina o Node a achar "@/lib/x" em src/lib/x.ts. Usado com --import antes dos testes.
import { registerHooks } from "node:module";

const SRC = new URL("../src/", import.meta.url);

registerHooks({
  resolve(alvo, contexto, proximo) {
    if (!alvo.startsWith("@/")) return proximo(alvo, contexto);
    return { ...proximo(new URL(`${alvo.slice(2)}.ts`, SRC).href, contexto), format: "module-typescript" };
  },
});
