import { Api } from "grammy";
import { ErroDeNegocio } from "@/domain/erros";
import { env } from "@/env";
import type { Publisher } from "./types";

export type ApiTelegram = Pick<Api, "sendMessage" | "sendPhoto" | "getChatMemberCount">;

const TRADUCOES: [RegExp, string][] = [
  [
    /bot is not a member|not enough rights|need administrator rights|have no rights/i,
    "O bot não está neste grupo/canal ou não é administrador",
  ],
  [/chat not found/i, "Chat não encontrado — confira o @usuario ou ID"],
  [/bot was kicked/i, "O bot foi removido deste chat"],
  [/unauthorized/i, "Token do bot recusado — confira TELEGRAM_BOT_TOKEN"],
];

/**
 * Mensagem em português para um erro da API; o texto original fica entre
 * parênteses para depuração. O `GrammyError` traz o texto da API em
 * `description`; erros de rede só têm `message`.
 */
export function traduzirErroTelegram(erro: unknown): string {
  const { description, message } = (erro ?? {}) as { description?: unknown; message?: unknown };
  const original = String(description ?? message ?? erro);
  const traducao = TRADUCOES.find(([padrao]) => padrao.test(original))?.[1];
  return `${traducao ?? "Falha no Telegram"} (${original})`;
}

/** Escapa texto puro para o `parse_mode: "HTML"` do Telegram. */
export function escaparHtml(texto: string): string {
  return texto.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function criarTelegramPublisher(api: ApiTelegram): Publisher {
  return {
    plataforma: "telegram",

    async enviar(destinoId, { texto, imagemUrl }) {
      const html = escaparHtml(texto);
      try {
        const mensagem = imagemUrl
          ? await api.sendPhoto(destinoId, imagemUrl, { caption: html, parse_mode: "HTML" })
          : await api.sendMessage(destinoId, html, { parse_mode: "HTML" });
        return { ok: true, mensagemId: String(mensagem.message_id) };
      } catch (erro) {
        return { ok: false, erro: traduzirErroTelegram(erro) };
      }
    },

    async contarMembros(destinoId) {
      try {
        return await api.getChatMemberCount(destinoId);
      } catch (erro) {
        throw new ErroDeNegocio(traduzirErroTelegram(erro));
      }
    },
  };
}

/** Publicador com o token do .env; `undefined` se o token não foi configurado. */
export function telegramDoEnv(): Publisher | undefined {
  const token = env.TELEGRAM_BOT_TOKEN;
  return token ? criarTelegramPublisher(new Api(token)) : undefined;
}
