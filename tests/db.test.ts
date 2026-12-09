import { tmpdir } from "node:os";
import { describe, expect, it, vi } from "vitest";
import { grupos, nichos } from "@/db/schema";
import { mensagemDeErro, migrate } from "@/db/migrate";
import { createTestDb } from "./helpers/db";

describe("mensagemDeErro", () => {
  it("mostra a causa escondida pelo erro do Drizzle", () => {
    const erro = new Error("Failed query: select 1", {
      cause: new Error('password authentication failed for user "promobot"'),
    });
    expect(mensagemDeErro(erro)).toBe(
      'Failed query: select 1\nCausa: password authentication failed for user "promobot"',
    );
  });

  it("segue a cadeia por até dois níveis de causa", () => {
    const erro = new Error("a", {
      cause: new Error("b", { cause: new Error("c", { cause: new Error("d") }) }),
    });
    expect(mensagemDeErro(erro)).toBe("a\nCausa: b\nCausa: c");
  });

  it("sem causa, só a mensagem (sem stack trace)", () => {
    expect(mensagemDeErro(new Error("connect ECONNREFUSED"))).toBe("connect ECONNREFUSED");
    expect(mensagemDeErro("texto solto")).toBe("texto solto");
  });
});

describe("getDb", () => {
  it("reaproveita a instância guardada em globalThis após reavaliar o módulo", async () => {
    const global = globalThis as { __promobotDb?: unknown };
    const falso = { falso: true };
    global.__promobotDb = falso;
    try {
      vi.resetModules();
      const { getDb } = await import("@/db/client");
      expect(getDb()).toBe(falso);
    } finally {
      delete global.__promobotDb;
    }
  });
});

describe("banco", () => {
  it("cria o nicho geral ao migrar", async () => {
    const db = await createTestDb();
    const linhas = await db.select({ slug: nichos.slug, nome: nichos.nome }).from(nichos);
    expect(linhas).toEqual([{ slug: "geral", nome: "Geral" }]);
  });

  it("migrar de novo não duplica o nicho geral", async () => {
    const db = await createTestDb();
    await migrate(db);
    expect(await db.select().from(nichos)).toHaveLength(1);
  });

  it("rejeita dois grupos com mesma plataforma e destinoId", async () => {
    const db = await createTestDb();
    const [geral] = await db.select().from(nichos);
    const grupo = {
      plataforma: "telegram" as const,
      nome: "Ofertas",
      nichoId: geral.id,
      destinoId: "-100123",
    };
    await db.insert(grupos).values(grupo);
    // Drizzle embrulha o erro do driver (DrizzleQueryError); o código PG fica em `cause`.
    await expect(db.insert(grupos).values(grupo)).rejects.toMatchObject({
      cause: { code: "23505" },
    });
  });
});

describe("migrate", () => {
  it("encontra as migrações fora da raiz do repositório", async () => {
    const original = process.cwd();
    process.chdir(tmpdir());
    try {
      // Módulos novos: o caminho das migrações é calculado ao importar.
      vi.resetModules();
      const { createDb } = await import("@/db/client");
      const { migrate: migrateNovo } = await import("@/db/migrate");
      const db = createDb("pglite://memory");
      await migrateNovo(db);
      expect(await db.select().from(nichos)).toHaveLength(1);
    } finally {
      process.chdir(original);
    }
  });
});
