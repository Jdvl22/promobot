import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSessao } from "@/auth/sessao";
import {
  acaoApagarGrupo,
  acaoAtualizarGrupo,
  acaoCriarGrupo,
} from "@/app/(painel)/grupos/actions";
import {
  acaoApagarNicho,
  acaoCriarNicho,
  acaoRenomearNicho,
} from "@/app/(painel)/nichos/actions";
import { getDb, type Db } from "@/db/client";
import { nichos } from "@/db/schema";
import { criarGrupo, listarGrupos } from "@/domain/grupos";
import { criarNicho, listarNichos } from "@/domain/nichos";
import { createTestDb } from "./helpers/db";

vi.mock("@/db/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/db/client")>()),
  getDb: vi.fn(),
}));
vi.mock("@/auth/sessao", () => ({ getSessao: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

function form(campos: Record<string, string | number>): FormData {
  const dados = new FormData();
  for (const [nome, valor] of Object.entries(campos)) dados.set(nome, String(valor));
  return dados;
}

function logado(sim: boolean) {
  vi.mocked(getSessao).mockResolvedValue({ logado: sim } as Awaited<ReturnType<typeof getSessao>>);
}

describe("actions do painel", () => {
  let db: Db;
  let geralId: number;

  beforeEach(async () => {
    db = await createTestDb();
    vi.mocked(getDb).mockReturnValue(db);
    logado(true);
    const [geral] = await db.select().from(nichos).where(eq(nichos.slug, "geral"));
    geralId = geral.id;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.mocked(getDb).mockReset();
  });

  const grupoValido = (extra: Record<string, string | number> = {}) =>
    form({
      plataforma: "telegram",
      tipo: "canal",
      nome: "Ofertas Tech",
      nichoId: geralId,
      destinoId: "@ofertastech",
      conviteUrl: "",
      ...extra,
    });

  describe("nichos", () => {
    it("criar com nome repetido devolve a mensagem do domínio", async () => {
      await expect(acaoCriarNicho(form({ nome: "Eletrônicos" }))).resolves.toEqual({ ok: true });
      await expect(acaoCriarNicho(form({ nome: "Eletrônicos" }))).resolves.toEqual({
        ok: false,
        erro: "Já existe um nicho com esse nome",
      });
    });

    it("apagar nicho com grupos devolve a mensagem do domínio", async () => {
      const nicho = await criarNicho(db, { nome: "Eletrônicos" });
      await criarGrupo(db, {
        plataforma: "telegram",
        nome: "G",
        nichoId: nicho.id,
        destinoId: "-1001",
      });
      await expect(acaoApagarNicho(form({ id: nicho.id }))).resolves.toEqual({
        ok: false,
        erro: "Este nicho tem grupos; mova-os antes",
      });
    });

    it("renomeia e apaga nicho vazio", async () => {
      const nicho = await criarNicho(db, { nome: "Casa" });
      await expect(acaoRenomearNicho(form({ id: nicho.id, nome: "Casa e Cozinha" }))).resolves.toEqual(
        { ok: true },
      );
      expect((await listarNichos(db)).map((n) => n.nome)).toContain("Casa e Cozinha");
      await expect(acaoApagarNicho(form({ id: nicho.id }))).resolves.toEqual({ ok: true });
      expect((await listarNichos(db)).map((n) => n.nome)).not.toContain("Casa e Cozinha");
    });
  });

  describe("grupos", () => {
    it("criar grupo válido devolve ok e o grupo aparece na lista", async () => {
      await expect(acaoCriarGrupo(grupoValido())).resolves.toEqual({ ok: true });
      const lista = await listarGrupos(db);
      expect(lista).toHaveLength(1);
      expect(lista[0]).toMatchObject({
        nome: "Ofertas Tech",
        plataforma: "telegram",
        tipo: "canal",
        destinoId: "@ofertastech",
        conviteUrl: null,
        status: "aberto",
      });
    });

    it("criar grupo já com status", async () => {
      await expect(acaoCriarGrupo(grupoValido({ status: "pausado" }))).resolves.toEqual({ ok: true });
      expect((await listarGrupos(db))[0].status).toBe("pausado");
    });

    it("criar grupo inválido devolve a mensagem de validação", async () => {
      await expect(acaoCriarGrupo(grupoValido({ conviteUrl: "nao-e-url" }))).resolves.toEqual({
        ok: false,
        erro: "O link de convite precisa ser uma URL válida",
      });
      expect(await listarGrupos(db)).toHaveLength(0);
    });

    it("atualizar só o status mantém o resto", async () => {
      const grupo = await criarGrupo(db, {
        plataforma: "telegram",
        nome: "G",
        nichoId: geralId,
        destinoId: "-1001",
        conviteUrl: "https://t.me/+abc",
      });
      await expect(acaoAtualizarGrupo(form({ id: grupo.id, status: "fechado" }))).resolves.toEqual({
        ok: true,
      });
      const [atual] = await listarGrupos(db);
      expect(atual).toMatchObject({ status: "fechado", nome: "G", conviteUrl: "https://t.me/+abc" });
    });

    it("atualizar com convite vazio limpa o convite", async () => {
      const grupo = await criarGrupo(db, {
        plataforma: "telegram",
        nome: "G",
        nichoId: geralId,
        destinoId: "-1001",
        conviteUrl: "https://t.me/+abc",
      });
      await acaoAtualizarGrupo(form({ id: grupo.id, nome: "G2", conviteUrl: "" }));
      expect((await listarGrupos(db))[0]).toMatchObject({ nome: "G2", conviteUrl: null });
    });

    it("apaga grupo", async () => {
      const grupo = await criarGrupo(db, {
        plataforma: "telegram",
        nome: "G",
        nichoId: geralId,
        destinoId: "-1001",
      });
      await expect(acaoApagarGrupo(form({ id: grupo.id }))).resolves.toEqual({ ok: true });
      expect(await listarGrupos(db)).toHaveLength(0);
    });
  });

  it("erro inesperado vira mensagem genérica e é logado no servidor", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getDb).mockImplementation(() => {
      throw new Error("conexão caiu");
    });
    await expect(acaoCriarNicho(form({ nome: "X" }))).resolves.toEqual({
      ok: false,
      erro: "Erro inesperado, tente de novo",
    });
    expect(log).toHaveBeenCalled();
  });

  describe("sem sessão", () => {
    it.each([
      ["acaoCriarNicho", acaoCriarNicho],
      ["acaoRenomearNicho", acaoRenomearNicho],
      ["acaoApagarNicho", acaoApagarNicho],
      ["acaoCriarGrupo", acaoCriarGrupo],
      ["acaoAtualizarGrupo", acaoAtualizarGrupo],
      ["acaoApagarGrupo", acaoApagarGrupo],
    ])("%s redireciona para /login sem tocar no banco", async (_nome, acao) => {
      logado(false);
      await expect(acao(form({ id: 1, nome: "X" }))).rejects.toMatchObject({
        digest: expect.stringContaining("/login"),
      });
      expect(getDb).not.toHaveBeenCalled();
    });
  });
});
