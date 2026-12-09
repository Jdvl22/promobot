import { and, asc, eq, getTableColumns, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import {
  grupos,
  gruposMembrosHistorico,
  nichos,
  plataformaEnum,
  statusGrupoEnum,
  tipoGrupoEnum,
} from "@/db/schema";
import {
  ErroDeNegocio,
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
  traduzirErroPg,
} from "./erros";

export type Grupo = typeof grupos.$inferSelect;
type Plataforma = Grupo["plataforma"];
type StatusGrupo = Grupo["status"];

const novoGrupoSchema = z.object({
  plataforma: z.enum(plataformaEnum.enumValues, { error: "Plataforma inválida" }),
  tipo: z.enum(tipoGrupoEnum.enumValues, { error: "Tipo de grupo inválido" }).optional(),
  nome: z.string().trim().min(1, "Informe o nome do grupo"),
  nichoId: z.number().int({ error: "Nicho inválido" }),
  destinoId: z.string().trim().min(1, "Informe o destino do grupo"),
  conviteUrl: z
    .url({ protocol: /^https?$/, error: "O link de convite precisa ser uma URL válida" })
    .nullish(),
});

const patchGrupoSchema = novoGrupoSchema
  .extend({ status: z.enum(statusGrupoEnum.enumValues, { error: "Status inválido" }) })
  .partial();

export type NovoGrupo = z.input<typeof novoGrupoSchema>;
export type PatchGrupo = z.input<typeof patchGrupoSchema>;

const MENSAGENS_PG = {
  [PG_UNIQUE_VIOLATION]: "Esse grupo já está cadastrado",
  [PG_FOREIGN_KEY_VIOLATION]: "Nicho não encontrado",
};

function validar<T>(schema: z.ZodType<T>, input: unknown): T {
  const resultado = schema.safeParse(input);
  if (!resultado.success) {
    throw new ErroDeNegocio(resultado.error.issues[0]?.message ?? "Dados inválidos");
  }
  return resultado.data;
}

export async function criarGrupo(db: Db, input: NovoGrupo): Promise<Grupo> {
  const valores = validar(novoGrupoSchema, input);
  const [grupo] = await traduzirErroPg(
    () => db.insert(grupos).values(valores).returning(),
    MENSAGENS_PG,
  );
  return grupo;
}

export async function atualizarGrupo(db: Db, id: number, patch: PatchGrupo): Promise<Grupo> {
  const valores = validar(patchGrupoSchema, patch);
  const consulta =
    Object.keys(valores).length === 0
      ? () => db.select().from(grupos).where(eq(grupos.id, id))
      : () => db.update(grupos).set(valores).where(eq(grupos.id, id)).returning();
  const [grupo] = await traduzirErroPg(consulta, MENSAGENS_PG);
  if (!grupo) throw new ErroDeNegocio("Grupo não encontrado");
  return grupo;
}

export async function listarGrupos(
  db: Db,
  filtro: { plataforma?: Plataforma; nichoId?: number; status?: StatusGrupo } = {},
): Promise<(Grupo & { nichoNome: string })[]> {
  const condicoes: SQL[] = [];
  if (filtro.plataforma) condicoes.push(eq(grupos.plataforma, filtro.plataforma));
  if (filtro.nichoId !== undefined) condicoes.push(eq(grupos.nichoId, filtro.nichoId));
  if (filtro.status) condicoes.push(eq(grupos.status, filtro.status));
  return db
    .select({ ...getTableColumns(grupos), nichoNome: nichos.nome })
    .from(grupos)
    .innerJoin(nichos, eq(nichos.id, grupos.nichoId))
    .where(and(...condicoes))
    .orderBy(asc(grupos.id));
}

export async function obterGrupo(
  db: Db,
  id: number,
): Promise<(Grupo & { nichoNome: string }) | undefined> {
  const [grupo] = await db
    .select({ ...getTableColumns(grupos), nichoNome: nichos.nome })
    .from(grupos)
    .innerJoin(nichos, eq(nichos.id, grupos.nichoId))
    .where(eq(grupos.id, id));
  return grupo;
}

export async function apagarGrupo(db: Db, id: number): Promise<void> {
  await db.delete(grupos).where(eq(grupos.id, id));
}

/** Atualiza a contagem atual do grupo e guarda a medição no histórico. */
export async function registrarMembros(db: Db, grupoId: number, membros: number): Promise<void> {
  const medidoEm = new Date();
  await db.transaction(async (tx) => {
    const atualizados = await tx
      .update(grupos)
      .set({ membrosAtual: membros, membrosAtualizadoEm: medidoEm })
      .where(eq(grupos.id, grupoId))
      .returning({ id: grupos.id });
    if (atualizados.length === 0) throw new ErroDeNegocio("Grupo não encontrado");
    await tx.insert(gruposMembrosHistorico).values({ grupoId, membros, medidoEm });
  });
}

/** Guarda o último erro de envio do grupo; `null` limpa. */
export async function registrarErro(db: Db, grupoId: number, erro: string | null): Promise<void> {
  await db.update(grupos).set({ ultimoErro: erro }).where(eq(grupos.id, grupoId));
}
