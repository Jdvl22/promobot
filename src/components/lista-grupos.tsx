import Link from "next/link";
import type { Grupo } from "@/domain/grupos";
import { formatarDataHora, tempoRelativo } from "@/lib/datas";
import { BadgeStatus } from "./badge-status";
import { PLATAFORMAS, TIPOS } from "./rotulos";

type GrupoDaLista = Grupo & { nichoNome: string };

const numero = new Intl.NumberFormat("pt-BR");

export function Membros({ grupo }: { grupo: Grupo }) {
  if (grupo.membrosAtual === null) return <span className="text-gray-500">—</span>;
  return <span className="tabular-nums">{numero.format(grupo.membrosAtual)}</span>;
}

export function Atualizado({ grupo }: { grupo: Grupo }) {
  const em = grupo.membrosAtualizadoEm;
  if (!em) return <span className="text-gray-500">nunca atualizado</span>;
  return (
    <time dateTime={em.toISOString()} title={formatarDataHora(em)} className="text-gray-600">
      atualizado {tempoRelativo(em)}
    </time>
  );
}

function Plataforma({ grupo }: { grupo: Grupo }) {
  return (
    <>
      {PLATAFORMAS[grupo.plataforma]}
      {grupo.tipo === "canal" && ` · ${TIPOS.canal}`}
    </>
  );
}

/** Cartões no celular, tabela a partir de `md`. */
export function ListaGrupos({ grupos }: { grupos: GrupoDaLista[] }) {
  return (
    <>
      <ul className="flex flex-col gap-3 md:hidden">
        {grupos.map((grupo) => (
          <li key={grupo.id}>
            <Link
              href={`/grupos/${grupo.id}`}
              className="flex flex-col gap-1 rounded-lg border border-gray-200 p-3 hover:bg-gray-50"
            >
              <span className="flex items-start justify-between gap-2">
                <span className="font-medium break-words">{grupo.nome}</span>
                <BadgeStatus status={grupo.status} />
              </span>
              <span className="text-sm text-gray-600">
                <Plataforma grupo={grupo} /> · {grupo.nichoNome}
              </span>
              <span className="text-sm">
                <Membros grupo={grupo} /> membros · <Atualizado grupo={grupo} />
              </span>
              {grupo.ultimoErro && (
                <span className="text-sm break-words text-red-600">{grupo.ultimoErro}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>

      <table className="hidden w-full text-left text-sm md:table">
        <thead className="border-b border-gray-200 text-gray-600">
          <tr>
            <th className="py-2 pr-3 font-medium">Nome</th>
            <th className="py-2 pr-3 font-medium">Plataforma</th>
            <th className="py-2 pr-3 font-medium">Nicho</th>
            <th className="py-2 pr-3 font-medium">Status</th>
            <th className="py-2 pr-3 text-right font-medium">Membros</th>
            <th className="py-2 font-medium">Atualizado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {grupos.map((grupo) => (
            <tr key={grupo.id} className="align-top">
              <td className="py-2 pr-3">
                <Link href={`/grupos/${grupo.id}`} className="font-medium underline">
                  {grupo.nome}
                </Link>
                {grupo.ultimoErro && (
                  <p className="mt-1 break-words text-red-600">{grupo.ultimoErro}</p>
                )}
              </td>
              <td className="py-2 pr-3">
                <Plataforma grupo={grupo} />
              </td>
              <td className="py-2 pr-3">{grupo.nichoNome}</td>
              <td className="py-2 pr-3">
                <BadgeStatus status={grupo.status} />
              </td>
              <td className="py-2 pr-3 text-right">
                <Membros grupo={grupo} />
              </td>
              <td className="py-2">
                <Atualizado grupo={grupo} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
