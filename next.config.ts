import type { NextConfig } from "next";
import { cabecalhosSeguranca } from "./src/lib/seguranca";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Esconde o botão "N" do Next no canto da tela durante o desenvolvimento
  devIndicators: false,
  partialPrefetching: true,
  headers: async () => cabecalhosSeguranca(process.env.NODE_ENV === "development"),
  turbopack: {
    // Raiz do projeto (evita confundir com outro package-lock fora da pasta)
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
