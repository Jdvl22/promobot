import { describe, expect, it, vi } from "vitest";
import { criarTelegramPublisher, type ApiTelegram } from "@/publishers/telegram";

function apiFalsa(sobrescrever: Partial<Record<keyof ApiTelegram, unknown>> = {}) {
  const api = {
    sendMessage: vi.fn().mockResolvedValue({ message_id: 42 }),
    sendPhoto: vi.fn().mockResolvedValue({ message_id: 43 }),
    getChatMemberCount: vi.fn().mockResolvedValue(120),
    ...sobrescrever,
  };
  return api as typeof api & ApiTelegram;
}

/** Erro no formato do `GrammyError` (mensagem + `description` da API). */
function erroDaApi(descricao: string) {
  return Object.assign(new Error(`Call to 'x' failed! (403: ${descricao})`), {
    description: descricao,
  });
}

describe("publicador do Telegram", () => {
  it("tem plataforma telegram", () => {
    expect(criarTelegramPublisher(apiFalsa()).plataforma).toBe("telegram");
  });

  it("envia texto com sendMessage em HTML", async () => {
    const api = apiFalsa();
    const resultado = await criarTelegramPublisher(api).enviar("@canal", { texto: "oi" });
    expect(api.sendMessage).toHaveBeenCalledWith("@canal", "oi", { parse_mode: "HTML" });
    expect(api.sendPhoto).not.toHaveBeenCalled();
    expect(resultado).toEqual({ ok: true, mensagemId: "42" });
  });

  it("com imagem usa sendPhoto com legenda", async () => {
    const api = apiFalsa();
    const resultado = await criarTelegramPublisher(api).enviar("-100123", {
      texto: "oferta",
      imagemUrl: "https://exemplo.com/foto.jpg",
    });
    expect(api.sendPhoto).toHaveBeenCalledWith("-100123", "https://exemplo.com/foto.jpg", {
      caption: "oferta",
      parse_mode: "HTML",
    });
    expect(api.sendMessage).not.toHaveBeenCalled();
    expect(resultado).toEqual({ ok: true, mensagemId: "43" });
  });

  it("escapa &, < e > do texto puro antes de enviar em HTML", async () => {
    const api = apiFalsa();
    const publicador = criarTelegramPublisher(api);
    await publicador.enviar("@canal", { texto: "Fone <JBL> & cabo" });
    expect(api.sendMessage).toHaveBeenCalledWith("@canal", "Fone &lt;JBL&gt; &amp; cabo", {
      parse_mode: "HTML",
    });
    await publicador.enviar("@canal", { texto: "<b>", imagemUrl: "https://exemplo.com/f.jpg" });
    expect(api.sendPhoto).toHaveBeenCalledWith("@canal", "https://exemplo.com/f.jpg", {
      caption: "&lt;b&gt;",
      parse_mode: "HTML",
    });
  });

  it("bot fora do canal vira erro em português com o texto original", async () => {
    const original = "Forbidden: bot is not a member of the channel chat";
    const api = apiFalsa({ sendMessage: vi.fn().mockRejectedValue(erroDaApi(original)) });
    const resultado = await criarTelegramPublisher(api).enviar("@canal", { texto: "oi" });
    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.erro).toContain("O bot não está neste grupo/canal ou não é administrador");
    expect(resultado.erro).toContain(original);
  });

  it("chat inexistente vira mensagem sobre o @usuario ou ID", async () => {
    const api = apiFalsa({
      sendMessage: vi.fn().mockRejectedValue(erroDaApi("Bad Request: chat not found")),
    });
    const resultado = await criarTelegramPublisher(api).enviar("@nada", { texto: "oi" });
    expect(resultado).toEqual({
      ok: false,
      erro: "Chat não encontrado — confira o @usuario ou ID (Bad Request: chat not found)",
    });
  });

  it("erro desconhecido mantém o texto original", async () => {
    const api = apiFalsa({ sendMessage: vi.fn().mockRejectedValue(new Error("fetch failed")) });
    const resultado = await criarTelegramPublisher(api).enviar("@canal", { texto: "oi" });
    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.erro).toContain("fetch failed");
  });

  it("conta membros com getChatMemberCount", async () => {
    const api = apiFalsa();
    await expect(criarTelegramPublisher(api).contarMembros("@canal")).resolves.toBe(120);
    expect(api.getChatMemberCount).toHaveBeenCalledWith("@canal");
  });

  it("falha ao contar membros lança Error em português", async () => {
    const api = apiFalsa({
      getChatMemberCount: vi.fn().mockRejectedValue(erroDaApi("Bad Request: not enough rights")),
    });
    await expect(criarTelegramPublisher(api).contarMembros("@canal")).rejects.toThrow(
      "O bot não está neste grupo/canal ou não é administrador (Bad Request: not enough rights)",
    );
  });
});
