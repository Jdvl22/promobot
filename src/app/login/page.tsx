import { redirect } from "next/navigation";
import { getSessao } from "@/auth/sessao";
import { FormularioLogin } from "./formulario";

export default async function LoginPage() {
  if ((await getSessao()).logado) redirect("/");
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="text-center text-2xl font-semibold">PromoBot</h1>
        <FormularioLogin />
      </div>
    </main>
  );
}
