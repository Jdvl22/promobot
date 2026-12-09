import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/env";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const PREFIXO_PGLITE = "pglite://";

export function createDb(url: string): Db {
  if (url.startsWith(PREFIXO_PGLITE)) {
    const caminho = url.slice(PREFIXO_PGLITE.length);
    if (caminho === "memory") {
      return drizzlePglite(new PGlite(), { schema }) as unknown as Db;
    }
    mkdirSync(caminho, { recursive: true });
    return drizzlePglite(new PGlite(caminho), { schema }) as unknown as Db;
  }
  return drizzlePostgres(postgres(url), { schema }) as unknown as Db;
}

// Guardada em `globalThis`: o `next dev` reavalia o módulo a cada recarga, e uma
// segunda PGlite no mesmo diretório de dados não pode ser aberta.
const global = globalThis as typeof globalThis & { __promobotDb?: Db };

export function getDb(): Db {
  global.__promobotDb ??= createDb(env.DATABASE_URL);
  return global.__promobotDb;
}
