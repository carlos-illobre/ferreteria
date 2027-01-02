// RF-CF-29 ADR-0034 §1: the figures of the reading of photos and a model's price, in plain words.
import { expect, it } from "vitest";
import type { AiPeriod } from "@shared/reading/aiFigures";
import {
  aiPriceText,
  failedShare,
  failedText,
  fewText,
  hourText,
  photoFacts,
  recipePriceText,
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
  expect(fewText(period({ attempts: 99 }))).toBe("Todavía son pocos intentos para decidir.");
  expect(fewText(period({ attempts: 100 }))).toBeNull();
});

it("RF-CF-29: what happened to the photos; of what was read, nothing until something is saved", () => {
  const some = { photos: 9, unread: 1, retried: 2 };
  expect(photoFacts(period(some))).toEqual([
    "Fotos sin leer: 1 de 9",
    "Fotos probadas de nuevo a mano: 2 de 9",
  ]);
  expect(photoFacts(period({ ...some, saved: 8, corrected: 2 }))).toContain(
    "Lecturas corregidas a mano: 2 de 8",
  );
});

it.each([
  ["gemini-3.5-flash-lite", "2026-12-31", "Cada foto cuesta hasta US$ 0,03, si la cuenta es paga."],
  ["gemini-3.8-flash", "2026-12-31", "Cada foto cuesta hasta US$ 0,04, si la cuenta es paga."],
  ["gemini-3.8-flash", "2027-01-02", "Cada foto cuesta hasta US$ 0,08, si la cuenta es paga."],
  ["claude-haiku-5-5", "2027-01-02", "Cada foto cuesta hasta US$ 0,01."],
  ["claude-sonnet-5-6", "2027-01-02", "Cada foto cuesta hasta US$ 0,10."],
] as const)("ADR-0034 §6: the most a photo costs with %s on %s", (model, day, said) => {
  expect(aiPriceText(model, new Date(`${day}T15:00:00Z`))).toBe(said);
});

it("ADR-0067 §8: the most an answer of the lists' AI costs, and when it is used", () => {
  expect(recipePriceText("claude-opus-5-6", new Date("2027-01-02T15:00:00Z"))).toBe(
    "Solo se usa con un formato de planilla nuevo. Cada respuesta de Claude Opus 5.6 cuesta hasta US$ 1,00; un formato lleva dos o más.",
  );
});
