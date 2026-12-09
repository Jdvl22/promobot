"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import type { Resultado } from "@/app/(painel)/acao-do-painel";

type Props = {
  acao: (dados: FormData) => Promise<Resultado>;
  children: React.ReactNode;
  className?: string;
  /** Pergunta de confirmação antes de enviar (ações destrutivas). */
  confirmar?: string;
  /** Limpa os campos depois de dar certo (ex.: formulário de criação). */
  limparAoSalvar?: boolean;
  /** Rota para onde ir depois de dar certo. */
  irPara?: string;
  /** Aviso mostrado depois de dar certo, quando a página não muda. */
  mensagemSucesso?: string;
};

/**
 * Formulário que chama uma action do painel e mostra o erro dela. Usa
 * `onSubmit` em vez de `action` para não limpar os campos quando a action
 * devolve erro (o React limpa formulários com `action` ao fim do envio).
 */
export function FormularioAcao({
  acao,
  children,
  className,
  confirmar,
  limparAoSalvar,
  irPara,
  mensagemSucesso,
}: Props) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (confirmar && !window.confirm(confirmar)) return;
    const form = evento.currentTarget;
    const dados = new FormData(form);
    iniciar(async () => {
      let resultado: Resultado;
      try {
        resultado = await acao(dados);
      } catch (erro) {
        // Redirect (sessão expirada → /login) e afins são do Next: deixa passar.
        unstable_rethrow(erro);
        setAviso({ ok: false, texto: "Erro inesperado, tente de novo" });
        return;
      }
      if (!resultado.ok) {
        setAviso({ ok: false, texto: resultado.erro });
        return;
      }
      const texto = resultado.mensagem ?? mensagemSucesso;
      setAviso(texto ? { ok: true, texto } : null);
      if (limparAoSalvar) form.reset();
      if (irPara) router.push(irPara);
    });
  }

  return (
    <form onSubmit={enviar} className={className}>
      <fieldset disabled={pendente} className="contents">
        {children}
      </fieldset>
      {aviso && (
        <p
          role={aviso.ok ? "status" : "alert"}
          className={`basis-full text-sm ${aviso.ok ? "text-green-700" : "text-red-600"}`}
        >
          {aviso.texto}
        </p>
      )}
    </form>
  );
}
