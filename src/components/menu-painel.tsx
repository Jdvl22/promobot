"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
  { href: "/", rotulo: "Início" },
  { href: "/grupos", rotulo: "Grupos" },
  { href: "/nichos", rotulo: "Nichos" },
];

function ativo(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function MenuPainel() {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu" className="grid grid-cols-3 gap-1 md:flex md:gap-2">
      {ITENS.map(({ href, rotulo }) => {
        const atual = ativo(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={atual ? "page" : undefined}
            className={`rounded-md px-3 py-2 text-center text-sm font-medium ${
              atual ? "bg-black text-white" : "text-gray-700 hover:bg-gray-100"
            }`}
          >
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
