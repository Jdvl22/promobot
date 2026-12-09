import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { ehRotaPublica } from "@/auth/rotas";
import { verificarSenha } from "@/auth/senha";

const hashDe = (senha: string) => bcrypt.hashSync(senha, 4);

describe("verificarSenha", () => {
  it("aceita a senha certa", async () => {
    await expect(verificarSenha("certa", hashDe("certa"))).resolves.toBe(true);
  });

  it("rejeita a senha errada depois de ~1 s", async () => {
    const hash = hashDe("certa");
    const inicio = performance.now();
    const resultado = await verificarSenha("errada", hash);
    expect(resultado).toBe(false);
    expect(performance.now() - inicio).toBeGreaterThanOrEqual(900);
  });

  it("rejeita hash inválido sem lançar", async () => {
    await expect(verificarSenha("certa", "nao-e-hash")).resolves.toBe(false);
  });
});

describe("ehRotaPublica", () => {
  it.each(["/login", "/g/eletronicos", "/_next/static/chunk.js", "/favicon.ico"])(
    "%s é pública",
    (rota) => {
      expect(ehRotaPublica(rota)).toBe(true);
    },
  );

  it.each(["/", "/grupos", "/login-falso", "/gx"])("%s é privada", (rota) => {
    expect(ehRotaPublica(rota)).toBe(false);
  });
});
