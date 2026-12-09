import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  // Hash bcrypt completo: um `$` não escapado no .env é expandido pelo dotenv e
  // corrompe o hash em silêncio; assim o erro aparece já no boot.
  ADMIN_PASSWORD_HASH: z.string().regex(/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/),
  TELEGRAM_BOT_TOKEN: z.string().min(1).optional(),
  TZ: z.string().min(1).default("America/Sao_Paulo"),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(raw: Record<string, string | undefined>): Env {
  // Strings vazias (ex.: `TELEGRAM_BOT_TOKEN=` no .env) contam como ausentes.
  const limpo = Object.fromEntries(
    Object.entries(raw).filter(([, valor]) => valor !== undefined && valor !== ""),
  );
  // Seguro extra: se um `\$` do .env chegar intacto (ex.: aspas simples), o hash ainda vale.
  if (typeof limpo.ADMIN_PASSWORD_HASH === "string") {
    limpo.ADMIN_PASSWORD_HASH = limpo.ADMIN_PASSWORD_HASH.replaceAll("\\$", "$");
  }
  const resultado = envSchema.safeParse(limpo);
  if (!resultado.success) {
    const nome = String(resultado.error.issues[0]?.path[0] ?? "desconhecida");
    throw new Error(`Variável de ambiente ausente ou inválida: ${nome}`);
  }
  return resultado.data;
}

let cache: Env | undefined;

/** Lido de `process.env` só no primeiro acesso a uma propriedade. */
export const env: Env = new Proxy({} as Env, {
  get(_alvo, prop) {
    // `then` (checagem de thenable) e símbolos (inspeção, coerção) não são variáveis.
    if (typeof prop === "symbol" || prop === "then") return undefined;
    cache ??= parseEnv(process.env);
    return cache[prop as keyof Env];
  },
});
