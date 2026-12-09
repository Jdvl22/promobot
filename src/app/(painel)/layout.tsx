import { exigirSessao } from "@/auth/exigir-sessao";
import { MenuPainel } from "@/components/menu-painel";
import { sair } from "./actions";

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  // O proxy já redireciona; a checagem aqui é a segunda camada recomendada pelo Next.
  await exigirSessao();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-gray-200">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:gap-6">
          <div className="flex items-center justify-between md:contents">
            <span className="text-lg font-semibold">PromoBot</span>
            <form action={sair} className="md:order-last md:ml-auto">
              <button
                type="submit"
                className="rounded-md px-3 py-2 text-sm font-medium hover:bg-gray-100"
              >
                Sair
              </button>
            </form>
          </div>
          <MenuPainel />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
