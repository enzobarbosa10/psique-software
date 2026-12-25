import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";
import { PRELIMINAR } from "@/content/legal";

// Só páginas que o buscador pode indexar: privacidade e termos entram quando deixarem de ser preliminares
export default function sitemap(): MetadataRoute.Sitemap {
  const paginas = PRELIMINAR ? ["/"] : ["/", "/privacidade", "/termos"];
  return paginas.map((p) => ({ url: new URL(p, SITE_URL).toString() }));
}
