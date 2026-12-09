import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { grupos, nichos } from "@/db/schema";
import { ErroDeNegocio } from "@/domain/erros";
import { criarGrupo } from "@/domain/grupos";
import { apagarNicho, criarNicho, listarNichos, renomearNicho } from "@/domain/nichos";
import { slugify } from "@/domain/slug";
import { createTestDb } from "../helpers/db";

describe("slugify", () => {
  it("remove acentos e espaços nas pontas", () => {
    expect(slugify("Eletrônicos ")).toBe("eletronicos");
  });

  it("troca símbolos e espaços por um hífen", () => {
    expect(slugify("Casa & Cozinha")).toBe("casa-cozinha");
  });
});

describe("nichos", () => {
  let db: Db;

  beforeEach(async () => {
    db = await createTestDb();
  });

  const grupoEm = (nichoId: number, destinoId: string) =>
    criarGrupo(db, { plataforma: "telegram", nome: destinoId, nichoId, destinoId });

  it("cria um nicho com slug", async () => {
    const nicho = await criarNicho(db, { nome: "Eletrônicos" });
    expect(nicho).toMatchObject({ nome: "Eletrônicos", slug: "eletronicos" });
  });

  it("recusa nicho com nome duplicado", async () => {
    await criarNicho(db, { nome: "Eletrônicos" });
    const tentativa = criarNicho(db, { nome: "Eletrônicos" });
    await expect(tentativa).rejects.toBeInstanceOf(ErroDeNegocio);
    await expect(tentativa).rejects.toThrow("Já existe um nicho com esse nome");
  });

  it("recusa nome que só difere em acento, caixa e espaço (mesmo slug)", async () => {
    await criarNicho(db, { nome: "Eletrônicos " });
    await expect(criarNicho(db, { nome: "eletronicos" })).rejects.toThrow(
      "Já existe um nicho com esse nome",
    );
  });

  it("recusa nicho com nome vazio", async () => {
    await expect(criarNicho(db, { nome: "  " })).rejects.toBeInstanceOf(ErroDeNegocio);
  });

  it("lista nichos com totalGrupos", async () => {
    const eletronicos = await criarNicho(db, { nome: "Eletrônicos" });
    await grupoEm(eletronicos.id, "-1");
    await grupoEm(eletronicos.id, "-2");
    const lista = await listarNichos(db);
    const porSlug = Object.fromEntries(lista.map((n) => [n.slug, n.totalGrupos]));
    expect(porSlug).toEqual({ geral: 0, eletronicos: 2 });
  });

  it("renomeia recalculando o slug", async () => {
    const nicho = await criarNicho(db, { nome: "Eletronicos" });
    const renomeado = await renomearNicho(db, nicho.id, "Casa & Cozinha");
    expect(renomeado).toMatchObject({ nome: "Casa & Cozinha", slug: "casa-cozinha" });
  });

  it("renomear para nome existente lança erro de duplicado", async () => {
    const nicho = await criarNicho(db, { nome: "Eletrônicos" });
    await expect(renomearNicho(db, nicho.id, "Geral")).rejects.toThrow(
      "Já existe um nicho com esse nome",
    );
  });

  it("renomear o geral troca só o nome; o slug continua geral e ele segue protegido", async () => {
    const [geral] = await db.select().from(nichos).where(eq(nichos.slug, "geral"));
    const renomeado = await renomearNicho(db, geral.id, "Promoções");
    expect(renomeado).toMatchObject({ id: geral.id, nome: "Promoções", slug: "geral" });
    await expect(apagarNicho(db, geral.id)).rejects.toThrow("O nicho Geral não pode ser apagado");
  });

  it("apaga nicho vazio", async () => {
    const nicho = await criarNicho(db, { nome: "Eletrônicos" });
    await apagarNicho(db, nicho.id);
    expect(await db.select().from(nichos).where(eq(nichos.id, nicho.id))).toHaveLength(0);
  });

  it("não apaga nicho com grupos", async () => {
    const nicho = await criarNicho(db, { nome: "Eletrônicos" });
    await grupoEm(nicho.id, "-1");
    const tentativa = apagarNicho(db, nicho.id);
    await expect(tentativa).rejects.toBeInstanceOf(ErroDeNegocio);
    await expect(tentativa).rejects.toThrow("Este nicho tem grupos; mova-os antes");
    expect(await db.select().from(grupos)).toHaveLength(1);
  });

  it("não apaga o nicho geral", async () => {
    const [geral] = await db.select().from(nichos).where(eq(nichos.slug, "geral"));
    const tentativa = apagarNicho(db, geral.id);
    await expect(tentativa).rejects.toBeInstanceOf(ErroDeNegocio);
    await expect(tentativa).rejects.toThrow("O nicho Geral não pode ser apagado");
  });
});
