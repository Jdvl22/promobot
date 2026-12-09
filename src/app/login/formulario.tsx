"use client";

import { useActionState } from "react";
import { entrar, type EstadoLogin } from "./actions";

const inicial: EstadoLogin = {};

export function FormularioLogin() {
  const [estado, acao, pendente] = useActionState(entrar, inicial);
  return (
    <form action={acao} className="flex w-full flex-col gap-3">
      <label htmlFor="senha" className="text-sm font-medium">
        Senha
      </label>
      <input
        id="senha"
        name="senha"
        type="password"
        required
        autoFocus
        autoComplete="current-password"
        className="rounded-md border border-gray-300 px-3 py-2 text-base"
      />
      {estado.erro && (
        <p role="alert" className="text-sm text-red-600">
          {estado.erro}
        </p>
      )}
      <button
        type="submit"
        disabled={pendente}
        className="rounded-md bg-black px-3 py-2 text-base font-medium text-white disabled:opacity-60"
      >
        Entrar
      </button>
    </form>
  );
}
