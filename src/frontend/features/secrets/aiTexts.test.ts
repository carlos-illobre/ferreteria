// RF-CF-29 ADR-0034 §1: the figures of the reading of photos and a model's price, in plain words.
import { expect, it } from "vitest";
import type { AiPeriod } from "@shared/reading/aiFigures";
import {
  aiPriceText,
  correctedText,
  failedShare,
  failedText,
  fewText,
  hourText,
  photosText,
} from "./aiTexts";

const period = (some: Partial<AiPeriod>): AiPeriod => ({
  ...{ attempts: 0, failed: 0, failures: [], photos: 0, unread: 0, retried: 0, saved: 0, corrected: 0 },
  ...some,
});

it.each([
  [0, 0, 0],
  [40, 0, 0],
  [500, 1, 1],
  [3, 1, 33],
  [500, 499, 99],
  [2, 2, 100],
])("RF-CF-29: of %i attempts, %i failed: %i %%", (attempts, failed, share) => {
  expect(failedShare({ attempts, failed })).toBe(share);
});

it("RF-CF-29: a period and an hour", () => {
  expect(failedText(period({}))).toBe("Sin fotos");
  expect(failedText(period({ attempts: 1 }))).toBe("Fallaron 0 de 1 intento");
  expect(failedText(period({ attempts: 61, failed: 1 }))).toBe("Falló 1 de 61 intentos");
  expect(hourText({ hour: 13, attempts: 0, failed: 0 })).toBe("Sin fotos");
  expect(hourText({ hour: 11, attempts: 47, failed: 9 })).toBe("19 % · 9 de 47");
});

it("RF-CF-29: few attempts to judge are said", () => {
  expect(fewText(period({ attempts: 99 }))).toMatch(
    /^Todavía son pocos intentos para decidir: 99 en 30 días/,
  );
  expect(fewText(period({ attempts: 100 }))).toBeNull();
});

it.each([
  [period({ photos: 1 }), "De 1 foto, ninguna quedó sin leer, y nadie tuvo que probar de nuevo."],
  [
    period({ photos: 9, unread: 1, retried: 2 }),
    "De 9 fotos, 1 quedó sin leer, y en 2 una persona tuvo que probar de nuevo.",
  ],
  [period({ photos: 9, unread: 3 }), "De 9 fotos, 3 quedaron sin leer, y nadie tuvo que probar de nuevo."],
])("RF-CF-29: the photos", (one, said) => {
  expect(photosText(one)).toBe(said);
});

it.each([
  [0, 0, "Todavía no se guardó ninguna lectura."],
  [1, 0, "De 1 lectura guardada, ninguna se corrigió a mano."],
  [8, 1, "De 8 lecturas guardadas, 1 se corrigió a mano."],
  [8, 2, "De 8 lecturas guardadas, 2 se corrigieron a mano."],
])("RF-CF-29: %i saved, %i corrected", (saved, corrected, said) => {
  expect(correctedText(period({ saved, corrected }))).toBe(said);
});

it("ADR-0034 §1: the price of the day", () => {
  expect(aiPriceText("gemini-3.5-flash-lite", new Date("2026-12-31T15:00:00Z"))).toContain(
    "US$ 0,30 por millón de tokens que lee y US$ 2,50 por millón",
  );
  expect(aiPriceText("gemini-3.8-flash", new Date("2027-01-02T15:00:00Z"))).toContain("US$ 1,50 por millón");
  expect(aiPriceText("claude-haiku-5-5", new Date("2027-01-02T15:00:00Z"))).toMatch(
    /^Anthropic cobra US\$ 0,10 /,
  );
});
