import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeStatus } from "@/components/badge-status";
import { botaoPerigo, botaoSecundario, campoClasse } from "@/components/estilos";
import { FormularioAcao } from "@/components/formulario-acao";
import { FormularioGrupo } from "@/components/formulario-grupo";
import { Atualizado, Membros } from "@/components/lista-grupos";
import { PLATAFORMAS, STATUS, TIPOS } from "@/components/rotulos";
import { getDb } from "@/db/client";
import { obterGrupo } from "@/domain/grupos";
import { listarNichos } from "@/domain/nichos";
import {
  acaoApagarGrupo,
  acaoAtualizarGrupo,
  acaoAtualizarMembrosAgora,
  acaoEnviarTeste,
} from "../actions";

export default async function GrupoPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const db = getDb();
  const [grupo, nichos] = await Promise.all([obterGrupo(db, id), listarNichos(db)]);
  if (!grupo) notFound();

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <Link href="/grupos" className="text-sm text-gray-600 underline">
        ← Grupos
      </Link>

      <section className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-2xl font-semibold break-words">{grupo.nome}</h1>
          <BadgeStatus status={grupo.status} />
        </div>
        <p className="text-sm text-gray-600">
          {PLATAFORMAS[grupo.plataforma]} · {TIPOS[grupo.tipo]} · {grupo.nichoNome}
        </p>
        <p className="text-sm">
          <Membros grupo={grupo} /> membros · <Atualizado grupo={grupo} />
        </p>
        {grupo.ultimoErro && (
          <p role="alert" className="text-sm break-words text-red-600">
            Último erro: {grupo.ultimoErro}
          </p>
        )}
      </section>

      <section aria-labelledby="titulo-conexao" className="flex flex-col gap-2">
        <h2 id="titulo-conexao" className="text-lg font-semibold">
          Conexão
        </h2>
        {grupo.plataforma === "telegram" ? (
          <div className="flex flex-col gap-2">
            <FormularioAcao acao={acaoEnviarTeste} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={grupo.id} />
              <button type="submit" className={botaoSecundario}>
                Enviar mensagem de teste
              </button>
            </FormularioAcao>
            <FormularioAcao
              acao={acaoAtualizarMembrosAgora}
              className="flex flex-wrap items-center gap-2"
            >
              <input type="hidden" name="id" value={grupo.id} />
              <button type="submit" className={botaoSecundario}>
                Atualizar membros agora
              </button>
            </FormularioAcao>
          </div>
        ) : (
          <p className="text-sm text-gray-600">
            Mensagem de teste e contagem de membros do WhatsApp: disponível na fase 3.
          </p>
        )}
      </section>

      <section aria-labelledby="titulo-status" className="flex flex-col gap-2">
        <h2 id="titulo-status" className="text-lg font-semibold">
          Status
        </h2>
        <FormularioAcao
          acao={acaoAtualizarGrupo}
          mensagemSucesso="Status salvo"
          className="flex flex-wrap gap-2"
        >
          <input type="hidden" name="id" value={grupo.id} />
          <label htmlFor="status-rapido" className="sr-only">
            Status
          </label>
          <select
            id="status-rapido"
            name="status"
            defaultValue={grupo.status}
            className={`${campoClasse} flex-1 basis-40`}
          >
            {Object.entries(STATUS).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </select>
          <button type="submit" className={botaoSecundario}>
            Mudar status
          </button>
        </FormularioAcao>
      </section>

      <section aria-labelledby="titulo-editar" className="flex flex-col gap-2">
        <h2 id="titulo-editar" className="text-lg font-semibold">
          Editar
        </h2>
        <FormularioGrupo
          acao={acaoAtualizarGrupo}
          nichos={nichos.map(({ id, nome }) => ({ id, nome }))}
          grupo={{
            id: grupo.id,
            plataforma: grupo.plataforma,
            tipo: grupo.tipo,
            nome: grupo.nome,
            nichoId: grupo.nichoId,
            destinoId: grupo.destinoId,
            conviteUrl: grupo.conviteUrl,
          }}
        />
      </section>

      <section className="border-t border-gray-200 pt-4">
        <FormularioAcao
          acao={acaoApagarGrupo}
          confirmar={`Apagar o grupo "${grupo.nome}"? O histórico de membros também some.`}
          irPara="/grupos"
          className="flex flex-col gap-2"
        >
          <input type="hidden" name="id" value={grupo.id} />
          <button type="submit" className={`${botaoPerigo} self-start`}>
            Apagar grupo
          </button>
        </FormularioAcao>
      </section>
    </div>
  );
}
