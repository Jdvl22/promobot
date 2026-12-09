/** Rotas acessíveis sem sessão: login, páginas públicas de grupo e assets do Next. */
export function ehRotaPublica(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname.startsWith("/g/") ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico"
  );
}
