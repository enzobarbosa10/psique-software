import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";

// Só a landing por enquanto: as outras páginas ainda são provisórias (noindex)
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: new URL("/", SITE_URL).toString() }];
}
