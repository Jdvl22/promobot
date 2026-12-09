import { getIronSession, nextProxyCookies } from "iron-session";
import { NextResponse, type NextRequest } from "next/server";
import { ehRotaPublica } from "@/auth/rotas";
import { opcoesSessao, type DadosSessao } from "@/auth/sessao";

/** Sem sessão do dono, qualquer rota privada redireciona para /login. */
export async function proxy(request: NextRequest) {
  if (ehRotaPublica(request.nextUrl.pathname)) return NextResponse.next();

  const response = NextResponse.next();
  const sessao = await getIronSession<DadosSessao>(
    nextProxyCookies(request, response),
    opcoesSessao(),
  );
  if (sessao.logado) return response;

  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
