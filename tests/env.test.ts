import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { parseEnv } from "@/env";

const validos = {
  DATABASE_URL: "pglite://memory",
  SESSION_SECRET: "x".repeat(32),
  ADMIN_PASSWORD_HASH: bcrypt.hashSync("senha", 4),
};

describe("parseEnv", () => {
  it("lança erro citando DATABASE_URL quando ausente", () => {
    expect(() => parseEnv({})).toThrow("DATABASE_URL");
  });

  it("lança erro citando SESSION_SECRET quando curta", () => {
    expect(() => parseEnv({ ...validos, SESSION_SECRET: "curta" })).toThrow(
      "Variável de ambiente ausente ou inválida: SESSION_SECRET",
    );
  });

  it("aceita um hash bcrypt de verdade", () => {
    expect(parseEnv(validos).ADMIN_PASSWORD_HASH).toBe(validos.ADMIN_PASSWORD_HASH);
  });

  it("aceita o hash com `\\$` que sobreviveu ao loader do .env", () => {
    const escapado = validos.ADMIN_PASSWORD_HASH.replaceAll("$", "\\$");
    expect(parseEnv({ ...validos, ADMIN_PASSWORD_HASH: escapado }).ADMIN_PASSWORD_HASH).toBe(
      validos.ADMIN_PASSWORD_HASH,
    );
  });

  it.each([
    // O que sobra de `$2b$04$...` quando o dotenv expande `$2b`, `$04` etc.
    ["corrompido pela expansão de $", validos.ADMIN_PASSWORD_HASH.replace(/^\$2b\$04\$/, "")],
    ["que não é bcrypt", "hash"],
  ])("lança erro citando ADMIN_PASSWORD_HASH com hash %s", (_caso, hash) => {
    expect(() => parseEnv({ ...validos, ADMIN_PASSWORD_HASH: hash })).toThrow(
      "Variável de ambiente ausente ou inválida: ADMIN_PASSWORD_HASH",
    );
  });

  it("usa America/Sao_Paulo como TZ padrão", () => {
    expect(parseEnv(validos).TZ).toBe("America/Sao_Paulo");
  });
});

describe("env (proxy)", () => {
  it("não lê process.env para `then` nem chaves símbolo", async () => {
    const { env } = await import("@/env");
    const alvo = env as unknown as Record<string | symbol, unknown>;
    expect(alvo.then).toBeUndefined();
    expect(alvo[Symbol.toPrimitive]).toBeUndefined();
    expect(alvo[Symbol.iterator]).toBeUndefined();
  });
});
