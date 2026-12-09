"use server";

import { apagarNicho, criarNicho, renomearNicho } from "@/domain/nichos";
import { acaoDoPainel, campo, campoId, type Resultado } from "../acao-do-painel";

export async function acaoCriarNicho(dados: FormData): Promise<Resultado> {
  return acaoDoPainel((db) => criarNicho(db, { nome: campo(dados, "nome") ?? "" }));
}

export async function acaoRenomearNicho(dados: FormData): Promise<Resultado> {
  return acaoDoPainel((db) => renomearNicho(db, campoId(dados), campo(dados, "nome") ?? ""));
}

export async function acaoApagarNicho(dados: FormData): Promise<Resultado> {
  return acaoDoPainel((db) => apagarNicho(db, campoId(dados)));
}
