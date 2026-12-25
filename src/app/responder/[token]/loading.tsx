import { Carregando } from "@/components/app/ui";

export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl px-5 pt-14">
      <Carregando rotulo="Carregando o formulário…" />
    </div>
  );
}
