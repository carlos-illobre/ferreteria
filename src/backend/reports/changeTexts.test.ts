// Each summary number against the period before up to the same point (CU-16, RF-RE-05).
import { describe, expect, it } from "vitest";
import { changeTexts, type Figures } from "./changeTexts";
import { periodWords } from "./periodWords";

const month = periodWords.month("2026-12-16");
const figures = ([sales, profit, fixedCosts, result]: number[]): Figures => ({
  sales: sales ?? 0,
  profit: profit ?? 0,
  fixedCosts: fixedCosts ?? 0,
  result: result ?? 0,
});

describe("changeTexts", () => {
  it("RF-RE-05: up and down in rounded percent; the month's sales say «a esta altura»", () => {
    expect(changeTexts(month, figures([1120, 770, 300, 470]), figures([1000, 1000, 300, -200]))).toEqual({
      sales: "+12 % que noviembre a esta altura",
      profit: "−23 % que noviembre",
      fixedCosts: "Igual que noviembre",
      result: "+335 % que noviembre",
    });
  });

  it("RF-RE-05: a period before with nothing has no percent; none of this period's fixed costs yet", () => {
    expect(
      changeTexts(periodWords.day("2026-12-16"), figures([500, 200, 0, 200]), figures([0, 0, 100, 0])),
    ).toEqual({
      sales: "Sin ventas ayer",
      profit: "Sin ganancia ayer",
      fixedCosts: "Sin costos fijos hoy",
      result: "Sin resultado ayer",
    });
  });

  it("RF-RE-05: fixed costs now against none before; thousands with a dot", () => {
    const week = periodWords.week("2026-12-16");
    expect(changeTexts(week, figures([25_000, 100, 50, 50]), figures([10, 1, 0, 1])).sales).toBe(
      "+249.900 % que la anterior",
    );
    expect(changeTexts(week, figures([1, 1, 50, 1]), figures([1, 1, 0, 1])).fixedCosts).toBe(
      "Sin costos fijos la semana anterior",
    );
  });
});
