const FUSO = "America/Sao_Paulo";

const relativo = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
const dataHora = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: FUSO,
});

const UNIDADES: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
];

/** "agora", "há 5 minutos", "ontem", "há 3 meses"... */
export function tempoRelativo(data: Date, agora: Date = new Date()): string {
  const segundos = (data.getTime() - agora.getTime()) / 1000;
  for (const [unidade, tamanho] of UNIDADES) {
    if (Math.abs(segundos) >= tamanho) {
      return relativo.format(Math.round(segundos / tamanho), unidade);
    }
  }
  return "agora";
}

/** Data e hora curtas em pt-BR, no fuso de São Paulo. */
export function formatarDataHora(data: Date): string {
  return dataHora.format(data);
}
