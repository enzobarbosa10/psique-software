import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Esconde o botão "N" do Next no canto da tela durante o desenvolvimento
  devIndicators: false,
  partialPrefetching: true,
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
