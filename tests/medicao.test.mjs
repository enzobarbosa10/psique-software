import assert from "node:assert/strict";
import { test } from "node:test";
import { enderecoMedido } from "@/lib/medicao";

const S = "https://exemplo.com";

test("mede só as páginas públicas", () => {
  for (const p of ["/", "/privacidade", "/termos"]) assert.equal(enderecoMedido(S + p), S + p);
});

test("nunca envia endereço do sistema, do login ou de paciente", () => {
  for (const p of ["/app", "/app/pacientes/123", "/login?voltar=%2Fapp", "/agendar/ana", "/sessao/abc", "/responder/abc", "/auth/callback?code=x", "/outra"]) {
    assert.equal(enderecoMedido(S + p), null, p);
  }
  assert.equal(enderecoMedido("inválido"), null);
});

test("depois de ? só ficam as marcas de campanha", () => {
  assert.equal(enderecoMedido(`${S}/?email=a@b.com&utm_source=insta&x=1#lista`), `${S}/?utm_source=insta`);
});
