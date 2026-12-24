// RF-AU-13 (S4 UI-14): a day in a sentence of Actividad: «3 de enero» in the year of now, with its year otherwise:
// with years kept there are many «5 de marzo».
import { describe, expect, it } from "vitest";
import { dayWords } from "./dayWords";

const now = new Date("2026-12-16T15:00:00.000Z");

describe("dayWords", () => {
  it("S4 UI-14: this year, without it; another one, with it; on the shop's calendar", () => {
    expect(dayWords(new Date("2026-01-03T15:00:00.000Z"), now)).toBe("3 de enero");
    expect(dayWords(new Date("2024-03-05T13:02:00.000Z"), now)).toBe("5 de marzo de 2024");
    // 00:30 on New Year's day in Buenos Aires: a day of next year.
    expect(dayWords(new Date("2027-01-01T03:30:00.000Z"), now)).toBe("1 de enero de 2027");
  });
});
