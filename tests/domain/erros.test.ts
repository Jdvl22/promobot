import { describe, expect, it } from "vitest";
import { codigoPg } from "@/domain/erros";

describe("codigoPg", () => {
  it("lê o código direto do erro (postgres-js)", () => {
    expect(codigoPg({ code: "23505" })).toBe("23505");
  });

  it("lê o código de cause (DrizzleQueryError)", () => {
    expect(codigoPg({ cause: { code: "23503" } })).toBe("23503");
  });

  it("devolve undefined para o que não é erro do banco", () => {
    expect(codigoPg(new Error("x"))).toBeUndefined();
    expect(codigoPg(null)).toBeUndefined();
  });
});
