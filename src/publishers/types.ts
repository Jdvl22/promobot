export type Plataforma = "whatsapp" | "telegram";

export type MensagemSaida = {
  /**
   * Texto puro, sem marcação. Cada publicador é responsável por escapar/formatar
   * para a sua plataforma (ex.: o do Telegram escapa `&`, `<` e `>` para HTML).
   */
  texto: string;
  imagemUrl?: string;
};

export type ResultadoEnvio = { ok: true; mensagemId: string } | { ok: false; erro: string };

/** Envia mensagens e lê dados de um grupo/canal numa plataforma. */
export interface Publisher {
  plataforma: Plataforma;
  enviar(destinoId: string, msg: MensagemSaida): Promise<ResultadoEnvio>;
  contarMembros(destinoId: string): Promise<number>;
}
