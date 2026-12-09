// O pacote é CommonJS empacotado: no ESM do Node só o import default funciona.
import nextEnv from "@next/env";

/**
 * Carrega o `.env` para os CLIs (worker, migrate) do mesmo jeito que o Next,
 * inclusive o `\$` escapado nos hashes bcrypt.
 */
export function carregarEnv(): void {
  nextEnv.loadEnvConfig(process.cwd());
}
