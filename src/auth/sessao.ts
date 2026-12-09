import { getIronSession, type IronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { env } from "@/env";

export type DadosSessao = { logado?: boolean };

const TRINTA_DIAS_S = 60 * 60 * 24 * 30;

export function opcoesSessao(): SessionOptions {
  return {
    cookieName: "promobot_sessao",
    password: env.SESSION_SECRET,
    ttl: TRINTA_DIAS_S,
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
  };
}

/** Sessão do dono a partir dos cookies da requisição atual (Server Components e Actions). */
export async function getSessao(): Promise<IronSession<DadosSessao>> {
  return getIronSession<DadosSessao>(await cookies(), opcoesSessao());
}
