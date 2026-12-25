// Entrega um dos arquivos de /app/dados. Lê tudo antes de responder: se algo falhar, não sai arquivo nenhum.
import { sessao } from "@/lib/auth";
import { FalhaLeitura, ehArquivo, gerarArquivo } from "@/lib/exportacao";

const SEM_CACHE = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

function recusa(texto: string, status: number) {
  return new Response(texto, { status, headers: { ...SEM_CACHE, "Content-Type": "text/plain; charset=utf-8" } });
}

export async function GET(_: Request, { params }: { params: Promise<{ arquivo: string }> }) {
  const { supabase, id } = await sessao();
  const { arquivo } = await params;
  if (!ehArquivo(arquivo)) return recusa("Arquivo não encontrado.", 404);

  try {
    const { nome, tipo, conteudo } = await gerarArquivo(supabase, id, arquivo);
    // Em fluxo, porque a Vercel limita a 4,5 MB a resposta enviada de uma vez
    return new Response(new Blob([conteudo]).stream(), {
      headers: { ...SEM_CACHE, "Content-Type": tipo, "Content-Disposition": `attachment; filename="${nome}"` },
    });
  } catch (e) {
    console.error("dados.baixar", arquivo, e instanceof FalhaLeitura ? `${e.tabela} ${e.codigo}` : "inesperado");
    return recusa("Não foi possível ler todos os seus dados, então nenhum arquivo foi gerado. Tente de novo em instantes.", 500);
  }
}
