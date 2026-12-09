"use server";

import type { Db } from "@/db/client";
import { ErroDeNegocio } from "@/domain/erros";
import {
  apagarGrupo,
  atualizarGrupo,
  criarGrupo,
  type NovoGrupo,
  obterGrupo,
  type PatchGrupo,
  registrarErro,
  registrarMembros,
} from "@/domain/grupos";
import { telegramDoEnv } from "@/publishers/telegram";
import { acaoDoPainel, campo, campoId, type Resultado } from "../acao-do-painel";

const MENSAGEM_TESTE = "✅ PromoBot conectado a este grupo.";

const CAMPOS_TEXTO = ["plataforma", "tipo", "nome", "destinoId", "status"] as const;

/**
 * Só os campos presentes no formulário entram no patch (o formulário de status
 * manda só `status`). Os valores seguem como vieram: o zod do domínio valida.
 */
function lerGrupo(dados: FormData): PatchGrupo {
  const patch: Record<string, unknown> = {};
  for (const nome of CAMPOS_TEXTO) {
    const valor = campo(dados, nome);
    if (valor !== undefined) patch[nome] = valor;
  }
  const nichoId = campo(dados, "nichoId");
  if (nichoId !== undefined) patch.nichoId = Number(nichoId);
  const conviteUrl = campo(dados, "conviteUrl");
  // Campo vazio = sem convite; o domínio só aceita URL http(s) ou null.
  if (conviteUrl !== undefined) patch.conviteUrl = conviteUrl.trim() || null;
  return patch as PatchGrupo;
}

export async function acaoCriarGrupo(dados: FormData): Promise<Resultado> {
  return acaoDoPainel((db) =>
    db.transaction(async (tx) => {
      const { status, ...novo } = lerGrupo(dados);
      const grupo = await criarGrupo(tx, novo as NovoGrupo);
      if (status) await atualizarGrupo(tx, grupo.id, { status });
    }),
  );
}

export async function acaoAtualizarGrupo(dados: FormData): Promise<Resultado> {
  return acaoDoPainel((db) => atualizarGrupo(db, campoId(dados), lerGrupo(dados)));
}

export async function acaoApagarGrupo(dados: FormData): Promise<Resultado> {
  return acaoDoPainel((db) => apagarGrupo(db, campoId(dados)));
}

/** Grupo do formulário e o publicador da plataforma dele (só Telegram por ora). */
async function grupoComPublisher(db: Db, dados: FormData) {
  const grupo = await obterGrupo(db, campoId(dados));
  if (!grupo) throw new ErroDeNegocio("Grupo não encontrado");
  if (grupo.plataforma !== "telegram") throw new ErroDeNegocio("WhatsApp: disponível na fase 3");
  const publisher = telegramDoEnv();
  if (!publisher) throw new ErroDeNegocio("Configure TELEGRAM_BOT_TOKEN no .env");
  return { grupo, publisher };
}

/**
 * Falha da plataforma vai para `ultimoErro` do grupo (igual ao job) e volta
 * como `ErroDeNegocio` para o aviso; sucesso limpa o erro.
 */
async function registrandoErro<T>(db: Db, grupoId: number, operacao: () => Promise<T>) {
  let valor: T;
  try {
    valor = await operacao();
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : String(erro);
    await registrarErro(db, grupoId, mensagem);
    throw new ErroDeNegocio(mensagem);
  }
  await registrarErro(db, grupoId, null);
  return valor;
}

export async function acaoEnviarTeste(dados: FormData): Promise<Resultado> {
  return acaoDoPainel(async (db) => {
    const { grupo, publisher } = await grupoComPublisher(db, dados);
    await registrandoErro(db, grupo.id, async () => {
      const resultado = await publisher.enviar(grupo.destinoId, { texto: MENSAGEM_TESTE });
      if (!resultado.ok) throw new ErroDeNegocio(resultado.erro);
    });
    return "Mensagem enviada";
  });
}

export async function acaoAtualizarMembrosAgora(dados: FormData): Promise<Resultado> {
  return acaoDoPainel(async (db) => {
    const { grupo, publisher } = await grupoComPublisher(db, dados);
    const membros = await registrandoErro(db, grupo.id, () =>
      publisher.contarMembros(grupo.destinoId),
    );
    await registrarMembros(db, grupo.id, membros);
    return `Membros: ${membros}`;
  });
}
