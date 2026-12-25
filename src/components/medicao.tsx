"use client";

// Visitas (Web Analytics) e velocidade (Speed Insights) da Vercel, sem cookies. Use só nas páginas públicas.
// O script continua na aba quando a pessoa segue para outra página, por isso o filtro confere cada envio.
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { enderecoMedido } from "@/lib/medicao";

function filtrar<T extends { url: string }>(evento: T) {
  const url = enderecoMedido(evento.url);
  return url ? { ...evento, url } : null;
}

export function Medicao() {
  return (
    <>
      <Analytics beforeSend={filtrar} />
      <SpeedInsights beforeSend={filtrar} />
    </>
  );
}
