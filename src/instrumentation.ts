/** Hook de boot do Next; a validação de ambiente só roda no runtime Node. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validarAmbiente } = await import("./instrumentation-node");
    validarAmbiente();
  }
}
