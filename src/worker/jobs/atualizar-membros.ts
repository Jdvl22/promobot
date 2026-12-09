import type { Db } from "@/db/client";
import { listarGrupos, registrarErro, registrarMembros } from "@/domain/grupos";
import type { Plataforma, Publisher } from "@/publishers/types";

/**
 * Lê a contagem de membros de cada grupo não pausado das plataformas com
 * publicador. A falha de um grupo fica em `ultimoErro` e não para os demais.
 */
export async function atualizarMembros(
  db: Db,
  publishers: Partial<Record<Plataforma, Publisher>>,
): Promise<{ atualizados: number; falhas: number }> {
  const resumo = { atualizados: 0, falhas: 0 };
  for (const grupo of await listarGrupos(db)) {
    const publisher = publishers[grupo.plataforma];
    if (!publisher || grupo.status === "pausado") continue;
    try {
      const membros = await publisher.contarMembros(grupo.destinoId);
      await registrarMembros(db, grupo.id, membros);
      await registrarErro(db, grupo.id, null);
      resumo.atualizados++;
    } catch (erro) {
      await registrarErro(db, grupo.id, erro instanceof Error ? erro.message : String(erro));
      resumo.falhas++;
    }
  }
  return resumo;
}
