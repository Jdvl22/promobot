import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { acaoAtualizarMembrosAgora, acaoEnviarTeste } from "@/app/(painel)/grupos/actions";
import { getSessao } from "@/auth/sessao";
import { getDb, type Db } from "@/db/client";
import { nichos } from "@/db/schema";
import { criarGrupo, obterGrupo, registrarErro } from "@/domain/grupos";
import { createTestDb } from "./helpers/db";

const falsos = vi.hoisted(() => ({
  env: { TELEGRAM_BOT_TOKEN: undefined as string | undefined },
  sendMessage: vi.fn(),
  getChatMemberCount: vi.fn(),
}));

vi.mock("@/env", () => ({ env: falsos.env }));
vi.mock("grammy", () => ({
  Api: class {
    sendMessage = falsos.sendMessage;
    sendPhoto = vi.fn();
    getChatMemberCount = falsos.getChatMemberCount;
  },
}));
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

describe("actions do Telegram", () => {
  let db: Db;
  let geralId: number;

  beforeEach(async () => {
    db = await createTestDb();
    vi.mocked(getDb).mockReturnValue(db);
    vi.mocked(getSessao).mockResolvedValue({ logado: true } as Awaited<
      ReturnType<typeof getSessao>
    >);
    falsos.env.TELEGRAM_BOT_TOKEN = "123:abc";
    falsos.sendMessage.mockResolvedValue({ message_id: 7 });
    falsos.getChatMemberCount.mockResolvedValue(120);
    const [geral] = await db.select().from(nichos).where(eq(nichos.slug, "geral"));
    geralId = geral.id;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const grupo = (plataforma: "telegram" | "whatsapp" = "telegram") =>
    criarGrupo(db, { plataforma, nome: "G", nichoId: geralId, destinoId: "@canal" });

  it("envia a mensagem de teste fixa ao destino do grupo", async () => {
    const { id } = await grupo();
    await expect(acaoEnviarTeste(form({ id }))).resolves.toEqual({
      ok: true,
      mensagem: "Mensagem enviada",
    });
    expect(falsos.sendMessage).toHaveBeenCalledWith(
      "@canal",
      "✅ PromoBot conectado a este grupo.",
      { parse_mode: "HTML" },
    );
  });

  it("falha no envio de teste devolve o erro traduzido", async () => {
    const { id } = await grupo();
    falsos.sendMessage.mockRejectedValue(
      Object.assign(new Error("x"), { description: "Bad Request: chat not found" }),
    );
    const resultado = await acaoEnviarTeste(form({ id }));
    expect(resultado).toMatchObject({ ok: false });
    expect(resultado.ok || resultado.erro).toContain("Chat não encontrado");
  });

  it("envio de teste que falha grava ultimoErro e revalida a tela", async () => {
    const { id } = await grupo();
    falsos.sendMessage.mockRejectedValue(
      Object.assign(new Error("x"), { description: "Bad Request: chat not found" }),
    );
    await acaoEnviarTeste(form({ id }));
    expect((await obterGrupo(db, id))?.ultimoErro).toContain("Chat não encontrado");
    expect(revalidatePath).toHaveBeenCalled();
  });

  it("envio de teste que dá certo limpa ultimoErro", async () => {
    const { id } = await grupo();
    await registrarErro(db, id, "erro antigo");
    await acaoEnviarTeste(form({ id }));
    expect((await obterGrupo(db, id))?.ultimoErro).toBeNull();
  });

  it("atualizar membros que falha grava ultimoErro e revalida a tela", async () => {
    const { id } = await grupo();
    falsos.getChatMemberCount.mockRejectedValue(
      Object.assign(new Error("x"), { description: "Forbidden: bot is not a member" }),
    );
    await acaoAtualizarMembrosAgora(form({ id }));
    expect((await obterGrupo(db, id))?.ultimoErro).toContain("não é administrador");
    expect(revalidatePath).toHaveBeenCalled();
  });

  it("atualizar membros agora registra a contagem e limpa o erro", async () => {
    const { id } = await grupo();
    await registrarErro(db, id, "erro antigo");
    await expect(acaoAtualizarMembrosAgora(form({ id }))).resolves.toEqual({
      ok: true,
      mensagem: "Membros: 120",
    });
    expect(await obterGrupo(db, id)).toMatchObject({ membrosAtual: 120, ultimoErro: null });
  });

  it("falha ao contar membros devolve o erro traduzido", async () => {
    const { id } = await grupo();
    falsos.getChatMemberCount.mockRejectedValue(
      Object.assign(new Error("x"), { description: "Forbidden: bot is not a member" }),
    );
    const resultado = await acaoAtualizarMembrosAgora(form({ id }));
    expect(resultado.ok || resultado.erro).toContain("não é administrador");
  });

  it.each([
    ["acaoEnviarTeste", acaoEnviarTeste],
    ["acaoAtualizarMembrosAgora", acaoAtualizarMembrosAgora],
  ])("%s sem token pede para configurar o .env", async (_nome, acao) => {
    const { id } = await grupo();
    falsos.env.TELEGRAM_BOT_TOKEN = undefined;
    await expect(acao(form({ id }))).resolves.toEqual({
      ok: false,
      erro: "Configure TELEGRAM_BOT_TOKEN no .env",
    });
    expect((await obterGrupo(db, id))?.ultimoErro).toBeNull();
  });

  it.each([
    ["acaoEnviarTeste", acaoEnviarTeste],
    ["acaoAtualizarMembrosAgora", acaoAtualizarMembrosAgora],
  ])("%s em grupo de WhatsApp avisa que é da fase 3", async (_nome, acao) => {
    const { id } = await grupo("whatsapp");
    await expect(acao(form({ id }))).resolves.toEqual({
      ok: false,
      erro: "WhatsApp: disponível na fase 3",
    });
    expect(falsos.sendMessage).not.toHaveBeenCalled();
    expect((await obterGrupo(db, id))?.ultimoErro).toBeNull();
  });

  it("grupo inexistente devolve erro", async () => {
    await expect(acaoEnviarTeste(form({ id: 999 }))).resolves.toEqual({
      ok: false,
      erro: "Grupo não encontrado",
    });
  });

  it("sem sessão redireciona sem tocar no banco", async () => {
    vi.mocked(getSessao).mockResolvedValue({ logado: false } as Awaited<
      ReturnType<typeof getSessao>
    >);
    await expect(acaoEnviarTeste(form({ id: 1 }))).rejects.toMatchObject({
      digest: expect.stringContaining("/login"),
    });
    expect(getDb).not.toHaveBeenCalled();
  });
});
