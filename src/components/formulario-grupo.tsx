"use client";

import { useState } from "react";
import type { Resultado } from "@/app/(painel)/acao-do-painel";
import type { Grupo } from "@/domain/grupos";
import { botaoPrimario, campoClasse, rotuloClasse } from "./estilos";
import { FormularioAcao } from "./formulario-acao";
import { DESCRICAO_STATUS, PLATAFORMAS, STATUS, TIPOS } from "./rotulos";

const AJUDA_DESTINO: Record<Grupo["plataforma"], string> = {
  telegram: "Adicione o bot como administrador do canal e cole aqui o @usuario ou o ID do chat.",
  whatsapp: "ID do grupo no WhatsApp (termina em @g.us). O número do bot precisa ser administrador.",
};

type Props = {
  acao: (dados: FormData) => Promise<Resultado>;
  nichos: { id: number; nome: string }[];
  /** Grupo sendo editado; sem ele, o formulário cria um grupo novo. */
  grupo?: Pick<
    Grupo,
    "id" | "plataforma" | "tipo" | "nome" | "nichoId" | "destinoId" | "conviteUrl"
  >;
  irPara?: string;
};

export function FormularioGrupo({ acao, nichos, grupo, irPara }: Props) {
  const [plataforma, setPlataforma] = useState<Grupo["plataforma"]>(
    grupo?.plataforma ?? "telegram",
  );

  return (
    <FormularioAcao
      acao={acao}
      irPara={irPara}
      mensagemSucesso={grupo ? "Alterações salvas" : undefined}
      className="flex flex-col gap-4"
    >
      {grupo && <input type="hidden" name="id" value={grupo.id} />}

      <Campo rotulo="Plataforma" id="plataforma">
        <select
          id="plataforma"
          name="plataforma"
          value={plataforma}
          onChange={(e) => setPlataforma(e.target.value as Grupo["plataforma"])}
          className={campoClasse}
        >
          {Object.entries(PLATAFORMAS).map(([valor, rotulo]) => (
            <option key={valor} value={valor}>
              {rotulo}
            </option>
          ))}
        </select>
      </Campo>

      {plataforma === "telegram" ? (
        <Campo rotulo="Tipo" id="tipo">
          <select id="tipo" name="tipo" defaultValue={grupo?.tipo ?? "canal"} className={campoClasse}>
            {Object.entries(TIPOS).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </select>
        </Campo>
      ) : (
        <input type="hidden" name="tipo" value="grupo" />
      )}

      <Campo rotulo="Nome" id="nome">
        <input id="nome" name="nome" required defaultValue={grupo?.nome} className={campoClasse} />
      </Campo>

      <Campo rotulo="Nicho" id="nichoId">
        <select id="nichoId" name="nichoId" defaultValue={grupo?.nichoId} className={campoClasse}>
          {nichos.map((nicho) => (
            <option key={nicho.id} value={nicho.id}>
              {nicho.nome}
            </option>
          ))}
        </select>
      </Campo>

      <Campo rotulo="Destino" id="destinoId" ajuda={AJUDA_DESTINO[plataforma]}>
        <input
          id="destinoId"
          name="destinoId"
          required
          defaultValue={grupo?.destinoId}
          aria-describedby="destinoId-ajuda"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={campoClasse}
        />
      </Campo>

      <Campo rotulo="Link de convite (opcional)" id="conviteUrl">
        <input
          id="conviteUrl"
          name="conviteUrl"
          type="url"
          inputMode="url"
          placeholder="https://"
          defaultValue={grupo?.conviteUrl ?? ""}
          className={campoClasse}
        />
      </Campo>

      {/* Na edição o status tem formulário próprio na página do grupo. */}
      {!grupo && (
        <Campo rotulo="Status" id="status">
          <select id="status" name="status" defaultValue="aberto" className={campoClasse}>
            {Object.entries(STATUS).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo} — {DESCRICAO_STATUS[valor as Grupo["status"]]}
              </option>
            ))}
          </select>
        </Campo>
      )}

      <button type="submit" className={`${botaoPrimario} self-start`}>
        {grupo ? "Salvar alterações" : "Cadastrar grupo"}
      </button>
    </FormularioAcao>
  );
}

function Campo({
  rotulo,
  id,
  ajuda,
  children,
}: {
  rotulo: string;
  id: string;
  ajuda?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={rotuloClasse}>
        {rotulo}
      </label>
      {children}
      {ajuda && (
        <p id={`${id}-ajuda`} className="text-sm text-gray-600">
          {ajuda}
        </p>
      )}
    </div>
  );
}
