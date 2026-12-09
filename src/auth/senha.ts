import bcrypt from "bcryptjs";

const ATRASO_FALHA_MS = 1000;

/** Compara com o hash bcrypt; em falha espera 1 s para frear tentativas em série. */
export async function verificarSenha(senha: string, hash: string): Promise<boolean> {
  let certa = false;
  try {
    certa = await bcrypt.compare(senha, hash);
  } catch {
    certa = false;
  }
  if (!certa) await new Promise((resolve) => setTimeout(resolve, ATRASO_FALHA_MS));
  return certa;
}
