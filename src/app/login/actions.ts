"use server";

import { redirect } from "next/navigation";
import { verificarSenha } from "@/auth/senha";
import { getSessao } from "@/auth/sessao";
import { env } from "@/env";

export type EstadoLogin = { erro?: string };

export async function entrar(_anterior: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const senha = formData.get("senha");
  if (typeof senha !== "string" || !(await verificarSenha(senha, env.ADMIN_PASSWORD_HASH))) {
    return { erro: "Senha incorreta" };
  }
  const sessao = await getSessao();
  sessao.logado = true;
  await sessao.save();
  redirect("/");
}
