import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { parseEnv } from "./env";

/**
 * Valida o ambiente no boot do servidor (dev/start) e encerra o processo citando
 * a variável faltante — sem isso o `next start` segue de pé respondendo 500.
 * O build não exige .env.
 */
export function validarAmbiente(): void {
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return;
  try {
    parseEnv(process.env);
  } catch (erro) {
    console.error(erro instanceof Error ? erro.message : erro);
    process.exit(1);
  }
}
