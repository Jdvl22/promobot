/** Erro esperado, com mensagem pronta para mostrar ao dono. */
export class ErroDeNegocio extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroDeNegocio";
  }
}

export const PG_UNIQUE_VIOLATION = "23505";
export const PG_FOREIGN_KEY_VIOLATION = "23503";

/**
 * Código SQLSTATE do Postgres num erro do banco. O Drizzle embrulha o erro do
 * driver (`DrizzleQueryError`) e o código fica em `cause`; sem o embrulho, fica
 * no próprio erro.
 */
export function codigoPg(erro: unknown): string | undefined {
  if (typeof erro !== "object" || erro === null) return undefined;
  const { code, cause } = erro as { code?: unknown; cause?: { code?: unknown } };
  const valor = code ?? cause?.code;
  return typeof valor === "string" ? valor : undefined;
}

/**
 * Executa `operacao` e troca violações do Postgres pelas mensagens dadas.
 * Outros erros passam adiante sem mudança.
 */
export async function traduzirErroPg<T>(
  operacao: () => Promise<T>,
  mensagens: Partial<Record<string, string>>,
): Promise<T> {
  try {
    return await operacao();
  } catch (erro) {
    const mensagem = mensagens[codigoPg(erro) ?? ""];
    if (mensagem) throw new ErroDeNegocio(mensagem);
    throw erro;
  }
}
