import cron from "node-cron";
import { getDb } from "@/db/client";
import { type Env, parseEnv } from "@/env";
import { carregarEnv } from "@/lib/carregar-env";
import { telegramDoEnv } from "@/publishers/telegram";
import type { Plataforma, Publisher } from "@/publishers/types";
import { atualizarMembros } from "./jobs/atualizar-membros";

// Os imports acima só leem o ambiente sob demanda (`env` e `getDb` são lazy).
carregarEnv();

let ambiente: Env;
try {
  ambiente = parseEnv(process.env);
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
}

const publishers: Partial<Record<Plataforma, Publisher>> = {};
const telegram = telegramDoEnv();
if (telegram) {
  publishers.telegram = telegram;
  console.log("Telegram ativo.");
} else {
  console.log("Telegram desativado: TELEGRAM_BOT_TOKEN não configurado.");
}

async function rodarAtualizarMembros(): Promise<void> {
  console.log("[atualizar-membros] início");
  try {
    const { atualizados, falhas } = await atualizarMembros(getDb(), publishers);
    console.log(`[atualizar-membros] fim: ${atualizados} atualizados, ${falhas} falhas`);
  } catch (erro) {
    console.error("[atualizar-membros] erro:", erro);
  }
}

cron.schedule("0 */6 * * *", rodarAtualizarMembros, {
  name: "atualizar-membros",
  timezone: ambiente.TZ,
  noOverlap: true,
});
await rodarAtualizarMembros();
console.log(`Worker rodando (fuso ${ambiente.TZ}).`);
