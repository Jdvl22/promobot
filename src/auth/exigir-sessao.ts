import { redirect } from "next/navigation";
import { getSessao } from "./sessao";

/**
 * Server Actions não passam pelo layout: cada uma chama isto antes de tudo.
 * Sem sessão do dono, redireciona para /login (lança, nada depois roda).
 */
export async function exigirSessao(): Promise<void> {
  if (!(await getSessao()).logado) redirect("/login");
}
