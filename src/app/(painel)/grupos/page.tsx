import Link from "next/link";
import { botaoPrimario, botaoSecundario, campoClasse, rotuloClasse } from "@/components/estilos";
import { ListaGrupos } from "@/components/lista-grupos";
import { PLATAFORMAS, STATUS } from "@/components/rotulos";
import { getDb } from "@/db/client";
import { listarGrupos } from "@/domain/grupos";
import { listarNichos } from "@/domain/nichos";

type Busca = Record<string, string | string[] | undefined>;

/** Valor do filtro só se for uma das opções conhecidas; o resto é ignorado. */
function opcao<T extends string>(valor: Busca[string], opcoes: Record<T, string>): T | undefined {
  return typeof valor === "string" && valor in opcoes ? (valor as T) : undefined;
}

export default async function GruposPage({ searchParams }: { searchParams: Promise<Busca> }) {
  const busca = await searchParams;
  const db = getDb();
  const nichos = await listarNichos(db);
  const nichoId = nichos.find((nicho) => String(nicho.id) === busca.nicho)?.id;
  const filtro = {
    plataforma: opcao(busca.plataforma, PLATAFORMAS),
    status: opcao(busca.status, STATUS),
    nichoId,
  };
  const grupos = await listarGrupos(db, filtro);
  const filtrando = Boolean(filtro.plataforma || filtro.status || nichoId !== undefined);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Grupos</h1>
        <Link href="/grupos/novo" className={botaoPrimario}>
          Novo grupo
        </Link>
      </div>

      <form method="get" className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 md:items-end">
        <Filtro rotulo="Plataforma" nome="plataforma" valor={filtro.plataforma}>
          {Object.entries(PLATAFORMAS).map(([valor, rotulo]) => (
            <option key={valor} value={valor}>
              {rotulo}
            </option>
          ))}
        </Filtro>
        <Filtro rotulo="Nicho" nome="nicho" valor={nichoId?.toString()}>
          {nichos.map((nicho) => (
            <option key={nicho.id} value={nicho.id}>
              {nicho.nome}
            </option>
          ))}
        </Filtro>
        <Filtro rotulo="Status" nome="status" valor={filtro.status}>
          {Object.entries(STATUS).map(([valor, rotulo]) => (
            <option key={valor} value={valor}>
              {rotulo}
            </option>
          ))}
        </Filtro>
        <div className="flex gap-2">
          <button type="submit" className={`${botaoSecundario} flex-1`}>
            Filtrar
          </button>
          {filtrando && (
            <Link href="/grupos" className={`${botaoSecundario} flex-1`}>
              Limpar
            </Link>
          )}
        </div>
      </form>

      {grupos.length > 0 ? (
        <ListaGrupos grupos={grupos} />
      ) : (
        <p className="text-gray-600">
          {filtrando ? "Nenhum grupo com esses filtros." : "Nenhum grupo cadastrado ainda."}
        </p>
      )}
    </div>
  );
}

function Filtro({
  rotulo,
  nome,
  valor,
  children,
}: {
  rotulo: string;
  nome: string;
  valor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={`filtro-${nome}`} className={rotuloClasse}>
        {rotulo}
      </label>
      <select id={`filtro-${nome}`} name={nome} defaultValue={valor ?? ""} className={campoClasse}>
        <option value="">Todos</option>
        {children}
      </select>
    </div>
  );
}
