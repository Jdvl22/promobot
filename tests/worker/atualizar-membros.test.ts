import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/client";
import { nichos } from "@/db/schema";
import { atualizarGrupo, criarGrupo, obterGrupo, registrarErro, type NovoGrupo } from "@/domain/grupos";
import type { Publisher } from "@/publishers/types";
import { atualizarMembros } from "@/worker/jobs/atualizar-membros";
import { createTestDb } from "../helpers/db";

function publisherFalso(contagens: Record<string, number>): Publisher {
  return {
    plataforma: "telegram",
    enviar: vi.fn(),
    contarMembros: vi.fn(async (destinoId: string) => {
      const membros = contagens[destinoId];
      if (membros === undefined) throw new Error("Chat não encontrado");
      return membros;
    }),
  };
}

describe("atualizarMembros", () => {
  let db: Db;
  let geralId: number;

  beforeEach(async () => {
    db = await createTestDb();
    const [geral] = await db.select().from(nichos).where(eq(nichos.slug, "geral"));
    geralId = geral.id;
  });

  const grupo = (extra: Partial<NovoGrupo>) =>
    criarGrupo(db, { plataforma: "telegram", nome: "G", nichoId: geralId, destinoId: "x", ...extra });

  it("registra a contagem de quem deu certo e o erro de quem falhou", async () => {
    const ok = await grupo({ destinoId: "@ok" });
    const falha = await grupo({ destinoId: "@falha" });
    await registrarErro(db, ok.id, "erro antigo");
    const telegram = publisherFalso({ "@ok": 120 });

    await expect(atualizarMembros(db, { telegram })).resolves.toEqual({
      atualizados: 1,
      falhas: 1,
    });

    expect(await obterGrupo(db, ok.id)).toMatchObject({ membrosAtual: 120, ultimoErro: null });
    const depois = await obterGrupo(db, falha.id);
    expect(depois?.membrosAtual).toBeNull();
    expect(depois?.ultimoErro).toContain("Chat não encontrado");
  });

  it("ignora grupos pausados e plataformas sem publicador", async () => {
    const pausado = await grupo({ destinoId: "@pausado" });
    await atualizarGrupo(db, pausado.id, { status: "pausado" });
    await grupo({ plataforma: "whatsapp", destinoId: "123@g.us" });
    const fechado = await grupo({ destinoId: "@fechado" });
    await atualizarGrupo(db, fechado.id, { status: "fechado" });
    const telegram = publisherFalso({ "@pausado": 5, "@fechado": 7 });

    await expect(atualizarMembros(db, { telegram })).resolves.toEqual({
      atualizados: 1,
      falhas: 0,
    });
    expect(telegram.contarMembros).toHaveBeenCalledTimes(1);
    expect(telegram.contarMembros).toHaveBeenCalledWith("@fechado");
    expect((await obterGrupo(db, pausado.id))?.membrosAtual).toBeNull();
  });

  it("sem publicadores não faz nada", async () => {
    await grupo({ destinoId: "@ok" });
    await expect(atualizarMembros(db, {})).resolves.toEqual({ atualizados: 0, falhas: 0 });
  });
});
