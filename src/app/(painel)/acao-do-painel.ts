import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/auth/exigir-sessao";
import { getDb, type Db } from "@/db/client";
import { ErroDeNegocio } from "@/domain/erros";

export type Resultado = { ok: true; mensagem?: string } | { ok: false; erro: string };

const MSG_INESPERADO = "Erro inesperado, tente de novo";

/**
 * Corpo comum das Server Actions do painel: exige a sessão (fora do try, para
 * o redirect de /login não virar mensagem), roda a operação e devolve um
 * `Resultado`. `ErroDeNegocio` vira a mensagem dele; o resto é logado aqui e
 * chega à UI só como mensagem genérica. Se a operação devolver uma string,
 * ela vira a `mensagem` de sucesso (ex.: "Membros: 120").
 */
export async function acaoDoPainel(operacao: (db: Db) => Promise<unknown>): Promise<Resultado> {
  await exigirSessao();
  let retorno: unknown;
  try {
    retorno = await operacao(getDb());
  } catch (erro) {
    if (erro instanceof ErroDeNegocio) {
      // A operação pode ter gravado algo antes de falhar (ex.: `ultimoErro`).
      revalidatePath("/", "layout");
      return { ok: false, erro: erro.message };
    }
    console.error("Erro inesperado numa action do painel:", erro);
    return { ok: false, erro: MSG_INESPERADO };
  }
  revalidatePath("/", "layout");
  return typeof retorno === "string" ? { ok: true, mensagem: retorno } : { ok: true };
}

/** Campo de texto do formulário; ausente vira `undefined`. */
export function campo(dados: FormData, nome: string): string | undefined {
  const valor = dados.get(nome);
  return typeof valor === "string" ? valor : undefined;
}

/** Id numérico do formulário; inválido vira `ErroDeNegocio`. */
export function campoId(dados: FormData, nome = "id"): number {
  const id = Number(campo(dados, nome));
  if (!Number.isInteger(id) || id <= 0) throw new ErroDeNegocio("Registro inválido");
  return id;
}
