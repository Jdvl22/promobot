import { fileURLToPath, pathToFileURL } from "node:url";
import { is } from "drizzle-orm";
import { PgliteDatabase } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import { carregarEnv } from "@/lib/carregar-env";
import { type Db, getDb } from "./client";
import { nichos } from "./schema";
import * as schema from "./schema";

// `drizzle/` na raiz do repositório, independente do diretório atual.
const migrationsFolder = fileURLToPath(new URL("../../drizzle", import.meta.url));

/** Aplica as migrações de `drizzle/` e garante o nicho `geral` (idempotente). */
export async function migrate(db: Db): Promise<void> {
  if (is(db, PgliteDatabase)) {
    await migratePglite(db as PgliteDatabase<typeof schema>, { migrationsFolder });
  } else {
    await migratePostgres(db as unknown as PostgresJsDatabase<typeof schema>, {
      migrationsFolder,
    });
  }
  await db.insert(nichos).values({ nome: "Geral", slug: "geral" }).onConflictDoNothing();
}

/**
 * Mensagem de erro para o CLI, sem stack trace. O Drizzle embrulha o erro do
 * driver (`DrizzleQueryError: Failed query: ...`) e a causa real (senha errada,
 * ECONNREFUSED) fica em `cause`; por isso a cadeia é seguida por até dois níveis.
 */
export function mensagemDeErro(erro: unknown): string {
  const partes: string[] = [];
  let atual: unknown = erro;
  for (let nivel = 0; nivel < 3 && atual !== undefined && atual !== null; nivel++) {
    const texto = atual instanceof Error ? atual.message : String(atual);
    if (texto && !partes.includes(texto)) partes.push(texto);
    atual = atual instanceof Error ? atual.cause : undefined;
  }
  return partes.join("\nCausa: ");
}

// CLI: `npm run db:migrate` (só roda quando executado diretamente).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Só no CLI, para os testes que importam `migrate` não lerem o .env.
  carregarEnv();
  try {
    await migrate(getDb());
    console.log("Migrações aplicadas.");
    process.exit(0);
  } catch (erro) {
    console.error(mensagemDeErro(erro));
    process.exit(1);
  }
}
