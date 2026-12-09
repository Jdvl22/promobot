import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { gruposMembrosHistorico, nichos } from "@/db/schema";
import { ErroDeNegocio } from "@/domain/erros";
import {
  apagarGrupo,
  atualizarGrupo,
  criarGrupo,
  listarGrupos,
  obterGrupo,
  type NovoGrupo,
  registrarErro,
  registrarMembros,
} from "@/domain/grupos";
import { createTestDb } from "../helpers/db";

describe("grupos", () => {
  let db: Db;
  let geralId: number;

  beforeEach(async () => {
    db = await createTestDb();
    const [geral] = await db.select().from(nichos).where(eq(nichos.slug, "geral"));
    geralId = geral.id;
  });

  const novo = (extra: Partial<NovoGrupo> = {}): NovoGrupo => ({
    plataforma: "telegram",
    nome: "Ofertas",
    nichoId: geralId,
    destinoId: "-100123",
    ...extra,
  });

  it("cria grupo com padrões", async () => {
    const grupo = await criarGrupo(db, novo());
    expect(grupo).toMatchObject({ nome: "Ofertas", tipo: "grupo", status: "aberto" });
  });

  it("recusa destinoId repetido na mesma plataforma", async () => {
    await criarGrupo(db, novo());
    const tentativa = criarGrupo(db, novo({ nome: "Outro" }));
    await expect(tentativa).rejects.toBeInstanceOf(ErroDeNegocio);
    await expect(tentativa).rejects.toThrow("Esse grupo já está cadastrado");
  });

  it("aceita o mesmo destinoId em outra plataforma", async () => {
    await criarGrupo(db, novo());
    await expect(criarGrupo(db, novo({ plataforma: "whatsapp" }))).resolves.toBeDefined();
  });

  it("recusa conviteUrl que não é URL", async () => {
    const tentativa = criarGrupo(db, novo({ conviteUrl: "não é url" }));
    await expect(tentativa).rejects.toBeInstanceOf(ErroDeNegocio);
    await expect(tentativa).rejects.toThrow(/convite/i);
  });

  it("recusa nicho inexistente", async () => {
    await expect(criarGrupo(db, novo({ nichoId: 9999 }))).rejects.toBeInstanceOf(ErroDeNegocio);
  });

  it("atualiza status e nome", async () => {
    const grupo = await criarGrupo(db, novo());
    const atualizado = await atualizarGrupo(db, grupo.id, { status: "fechado", nome: "Novo" });
    expect(atualizado).toMatchObject({ status: "fechado", nome: "Novo" });
  });

  it("atualizar para destino duplicado lança erro de negócio", async () => {
    await criarGrupo(db, novo());
    const outro = await criarGrupo(db, novo({ destinoId: "-200" }));
    await expect(atualizarGrupo(db, outro.id, { destinoId: "-100123" })).rejects.toThrow(
      "Esse grupo já está cadastrado",
    );
  });

  it("lista grupos com nichoNome e filtra por status", async () => {
    const aberto = await criarGrupo(db, novo());
    const fechado = await criarGrupo(db, novo({ destinoId: "-200" }));
    await atualizarGrupo(db, fechado.id, { status: "fechado" });

    const abertos = await listarGrupos(db, { status: "aberto" });
    expect(abertos.map((g) => g.id)).toEqual([aberto.id]);
    expect(abertos[0].nichoNome).toBe("Geral");
    expect(await listarGrupos(db)).toHaveLength(2);
  });

  it("filtra por plataforma e nicho", async () => {
    await criarGrupo(db, novo());
    const wpp = await criarGrupo(db, novo({ plataforma: "whatsapp" }));
    const lista = await listarGrupos(db, { plataforma: "whatsapp", nichoId: geralId });
    expect(lista.map((g) => g.id)).toEqual([wpp.id]);
  });

  it("registrarMembros atualiza o grupo e grava histórico", async () => {
    const grupo = await criarGrupo(db, novo());
    await registrarMembros(db, grupo.id, 250);
    const [atual] = await listarGrupos(db);
    expect(atual.membrosAtual).toBe(250);
    expect(atual.membrosAtualizadoEm).toBeInstanceOf(Date);
    const historico = await db.select().from(gruposMembrosHistorico);
    expect(historico).toHaveLength(1);
    expect(historico[0]).toMatchObject({ grupoId: grupo.id, membros: 250 });
  });

  it("registrarErro grava e limpa o último erro", async () => {
    const grupo = await criarGrupo(db, novo());
    await registrarErro(db, grupo.id, "bot removido");
    expect((await listarGrupos(db))[0].ultimoErro).toBe("bot removido");
    await registrarErro(db, grupo.id, null);
    expect((await listarGrupos(db))[0].ultimoErro).toBeNull();
  });

  it("apaga grupo", async () => {
    const grupo = await criarGrupo(db, novo());
    await registrarMembros(db, grupo.id, 10);
    await apagarGrupo(db, grupo.id);
    expect(await listarGrupos(db)).toHaveLength(0);
  });
});

describe("obterGrupo", () => {
  it("devolve o grupo com nichoNome, ou undefined se não existe", async () => {
    const db = await createTestDb();
    const [geral] = await db.select().from(nichos).where(eq(nichos.slug, "geral"));
    const grupo = await criarGrupo(db, {
      plataforma: "telegram",
      nome: "Ofertas",
      nichoId: geral.id,
      destinoId: "-100123",
    });
    await expect(obterGrupo(db, grupo.id)).resolves.toMatchObject({
      id: grupo.id,
      nichoNome: geral.nome,
    });
    await expect(obterGrupo(db, grupo.id + 1)).resolves.toBeUndefined();
  });
});
