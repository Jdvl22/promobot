import Link from "next/link";
import { BadgeStatus } from "@/components/badge-status";
import { statusGrupoEnum } from "@/db/schema";
import { getDb } from "@/db/client";
import { listarGrupos } from "@/domain/grupos";

const numero = new Intl.NumberFormat("pt-BR");

export default async function Inicio() {
  const grupos = await listarGrupos(getDb());
  const membros = grupos.reduce((soma, grupo) => soma + (grupo.membrosAtual ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Início</h1>
      <section aria-labelledby="titulo-grupos" className="flex flex-col gap-3">
        <h2 id="titulo-grupos" className="text-lg font-semibold">
          Grupos
        </h2>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Total rotulo="Grupos" valor={grupos.length} />
          <Total rotulo="Membros somados" valor={membros} />
          {statusGrupoEnum.enumValues.map((status) => (
            <Total
              key={status}
              rotulo={<BadgeStatus status={status} />}
              valor={grupos.filter((grupo) => grupo.status === status).length}
            />
          ))}
        </dl>
        {grupos.length === 0 && (
          <p className="text-gray-600">
            Nenhum grupo ainda.{" "}
            <Link href="/grupos/novo" className="font-medium underline">
              Cadastrar o primeiro
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}

function Total({ rotulo, valor }: { rotulo: React.ReactNode; valor: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-gray-200 p-3">
      <dt className="text-sm text-gray-600">{rotulo}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{numero.format(valor)}</dd>
    </div>
  );
}
