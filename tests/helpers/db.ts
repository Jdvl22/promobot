import { createDb, type Db } from "@/db/client";
import { migrate } from "@/db/migrate";

/** PGlite em memória, já migrado (com o nicho `geral`). */
export async function createTestDb(): Promise<Db> {
  const db = createDb("pglite://memory");
  await migrate(db);
  return db;
}
