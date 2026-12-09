import { describe, expect, it } from "vitest";
import { formatarDataHora, tempoRelativo } from "@/lib/datas";

const agora = new Date("2026-11-28T12:00:00Z");
const antes = (ms: number) => new Date(agora.getTime() - ms);
const MIN = 60_000;

describe("tempoRelativo", () => {
  it.each([
    [antes(10_000), "agora"],
    [antes(5 * MIN), "há 5 minutos"],
    [antes(3 * 60 * MIN), "há 3 horas"],
    [antes(24 * 60 * MIN), "ontem"],
    [antes(10 * 24 * 60 * MIN), "há 10 dias"],
    [antes(90 * 24 * 60 * MIN), "há 3 meses"],
  ])("%s → %s", (data, esperado) => {
    expect(tempoRelativo(data, agora)).toBe(esperado);
  });
});

describe("formatarDataHora", () => {
  it("usa pt-BR no fuso de São Paulo", () => {
    expect(formatarDataHora(agora)).toBe("28/11/2026, 09:00");
  });
});
