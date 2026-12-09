import Link from "next/link";
import { FormularioGrupo } from "@/components/formulario-grupo";
import { getDb } from "@/db/client";
import { listarNichos } from "@/domain/nichos";
import { acaoCriarGrupo } from "../actions";

export default async function NovoGrupoPage() {
  const nichos = await listarNichos(getDb());
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <Link href="/grupos" className="text-sm text-gray-600 underline">
        ← Grupos
      </Link>
      <h1 className="text-2xl font-semibold">Novo grupo</h1>
      <FormularioGrupo
        acao={acaoCriarGrupo}
        nichos={nichos.map(({ id, nome }) => ({ id, nome }))}
        irPara="/grupos"
      />
    </div>
  );
}
