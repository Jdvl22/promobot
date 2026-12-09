"use server";

import { redirect } from "next/navigation";
import { getSessao } from "@/auth/sessao";

export async function sair() {
  (await getSessao()).destroy();
  redirect("/login");
}
