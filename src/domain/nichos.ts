import { asc, count, eq, getTableColumns } from "drizzle-orm";
import type { Db } from "@/db/client";
import { grupos, nichos } from "@/db/schema";
import {
  ErroDeNegocio,
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
  traduzirErroPg,
} from "./erros";
import { slugify } from "./slug";

export type Nicho = typeof nichos.$inferSelect;

const SLUG_GERAL = "geral";
const MSG_DUPLICADO = "Já existe um nicho com esse nome";
const MSG_TEM_GRUPOS = "Este nicho tem grupos; mova-os antes";

function validarNome(nome: string): { nome: string; slug: string } {
  const limpo = nome.trim();
  const slug = slugify(limpo);
  if (!slug) throw new ErroDeNegocio("Informe um nome para o nicho");
  return { nome: limpo, slug };
}

export async function criarNicho(db: Db, input: { nome: string }): Promise<Nicho> {
  const valores = validarNome(input.nome);
  const [nicho] = await traduzirErroPg(
    () => db.insert(nichos).values(valores).returning(),
    { [PG_UNIQUE_VIOLATION]: MSG_DUPLICADO },
  );
  return nicho;
}

export async function listarNichos(db: Db): Promise<(Nicho & { totalGrupos: number })[]> {
  return db
    .select({ ...getTableColumns(nichos), totalGrupos: count(grupos.id) })
    .from(nichos)
    .leftJoin(grupos, eq(grupos.nichoId, nichos.id))
    .groupBy(nichos.id)
    .orderBy(asc(nichos.nome));
}

export async function renomearNicho(db: Db, id: number, nome: string): Promise<Nicho> {
  const valores = validarNome(nome);
  const [atual] = await db.select({ slug: nichos.slug }).from(nichos).where(eq(nichos.id, id));
  if (!atual) throw new ErroDeNegocio("Nicho não encontrado");
  // O slug `geral` identifica o nicho protegido: só o nome de exibição muda.
  const novos = atual.slug === SLUG_GERAL ? { nome: valores.nome } : valores;
  const [nicho] = await traduzirErroPg(
    () => db.update(nichos).set(novos).where(eq(nichos.id, id)).returning(),
    { [PG_UNIQUE_VIOLATION]: MSG_DUPLICADO },
  );
  if (!nicho) throw new ErroDeNegocio("Nicho não encontrado");
  return nicho;
}

export async function apagarNicho(db: Db, id: number): Promise<void> {
  const [nicho] = await db.select({ slug: nichos.slug }).from(nichos).where(eq(nichos.id, id));
  if (!nicho) return;
  if (nicho.slug === SLUG_GERAL) {
    throw new ErroDeNegocio("O nicho Geral não pode ser apagado");
  }
  const [{ total }] = await db
    .select({ total: count() })
    .from(grupos)
    .where(eq(grupos.nichoId, id));
  if (total > 0) throw new ErroDeNegocio(MSG_TEM_GRUPOS);
  // A FK (restrict) cobre um grupo criado entre a contagem e o delete.
  await traduzirErroPg(() => db.delete(nichos).where(eq(nichos.id, id)), {
    [PG_FOREIGN_KEY_VIOLATION]: MSG_TEM_GRUPOS,
  });
}
