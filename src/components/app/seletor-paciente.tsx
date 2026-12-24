"use client";

// Escolher um paciente da lista ou cadastrar um novo só com o nome, sem sair da tela
import { useState } from "react";
import { Campo, CampoEscolha } from "@/components/app/ui";

export function SeletorPaciente({
  pacientes,
  inicial,
}: {
  pacientes: { id: string; nome: string }[];
  inicial?: string;
}) {
  const [valor, setValor] = useState(inicial ?? (pacientes.length ? "" : "novo"));
  return (
    <div className="space-y-4">
      <CampoEscolha rotulo="Paciente" name="paciente_id" value={valor} onChange={(e) => setValor(e.target.value)} required>
        {pacientes.length > 0 && (
          <option value="" disabled>
            Escolha na lista
          </option>
        )}
        <option value="novo">+ Paciente novo</option>
        {pacientes.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nome}
          </option>
        ))}
      </CampoEscolha>
      {valor === "novo" && (
        <Campo
          rotulo="Nome do paciente novo"
          name="novo_nome"
          required
          maxLength={120}
          autoComplete="off"
          autoFocus={pacientes.length > 0}
          dica="Você completa o cadastro depois, na ficha do paciente."
        />
      )}
    </div>
  );
}
