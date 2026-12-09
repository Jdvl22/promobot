import { botaoPerigo, botaoPrimario, botaoSecundario, campoClasse } from "@/components/estilos";
import { FormularioAcao } from "@/components/formulario-acao";
import { getDb } from "@/db/client";
import { listarNichos } from "@/domain/nichos";
import { acaoApagarNicho, acaoCriarNicho, acaoRenomearNicho } from "./actions";

export default async function NichosPage() {
  const nichos = await listarNichos(getDb());

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Nichos</h1>

      <FormularioAcao acao={acaoCriarNicho} limparAoSalvar className="flex flex-wrap gap-2">
        <label htmlFor="novo-nicho" className="sr-only">
          Nome do novo nicho
        </label>
        <input
          id="novo-nicho"
          name="nome"
          required
          placeholder="Novo nicho, ex.: Eletrônicos"
          className={`${campoClasse} flex-1 basis-48`}
        />
        <button type="submit" className={botaoPrimario}>
          Criar
        </button>
      </FormularioAcao>

      <ul className="flex flex-col divide-y divide-gray-200 rounded-lg border border-gray-200">
        {nichos.map((nicho) => (
          <li key={nicho.id} className="flex flex-col gap-3 p-3">
            <p className="text-sm text-gray-600">
              <span className="font-medium text-gray-900">{nicho.nome}</span> ·{" "}
              {nicho.totalGrupos === 1 ? "1 grupo" : `${nicho.totalGrupos} grupos`}
            </p>
            <div className="flex flex-wrap gap-2">
              <FormularioAcao
                acao={acaoRenomearNicho}
                mensagemSucesso="Nome salvo"
                className="flex flex-1 basis-64 flex-wrap gap-2"
              >
                <input type="hidden" name="id" value={nicho.id} />
                <label htmlFor={`nome-${nicho.id}`} className="sr-only">
                  Novo nome de {nicho.nome}
                </label>
                <input
                  id={`nome-${nicho.id}`}
                  name="nome"
                  required
                  defaultValue={nicho.nome}
                  className={`${campoClasse} flex-1 basis-40`}
                />
                <button type="submit" className={botaoSecundario}>
                  Renomear
                </button>
              </FormularioAcao>
              {nicho.slug !== "geral" && (
                <FormularioAcao
                  acao={acaoApagarNicho}
                  confirmar={`Apagar o nicho "${nicho.nome}"?`}
                  className="flex flex-wrap gap-2"
                >
                  <input type="hidden" name="id" value={nicho.id} />
                  <button type="submit" className={botaoPerigo}>
                    Apagar
                  </button>
                </FormularioAcao>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
