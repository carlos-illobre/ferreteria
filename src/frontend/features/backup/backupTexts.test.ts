// CU-20 RF-CF-12 RF-CF-20: how «Copias de seguridad» says an operation, a size and how long a test took.
import { describe, expect, it } from "vitest";
import { durationText, runTitle, sizeText } from "./backupTexts";

describe("backupTexts", () => {
  it.each([
    [{ operation: "copy", copyKind: "diaria" }, "Copia diaria"],
    [{ operation: "copy", copyKind: "manual" }, "Copia hecha a mano"],
    [{ operation: "copy", copyKind: null }, "Copia"],
    [{ operation: "test", copyKind: null }, "Prueba de restauración"],
    [{ operation: "restore", copyKind: null }, "Restauración desde la terminal"],
    [{ operation: "alert", copyKind: null }, "Alerta"],
  ] as const)("RF-CF-20: %o is «%s»", (run, title) => {
    expect(runTitle(run)).toBe(title);
  });

  it.each([
    [12_870_000, "12,9 MB"],
    [128_400_000, "128 MB"],
    [1_420_000_000, "1,4 GB"],
  ])("RF-CF-12: %i bytes take «%s» in Drive", (bytes, text) => {
    expect(sizeText(bytes)).toBe(text);
  });

  it.each([
    [252_000, "4 minutos"],
    [60_000, "1 minuto"],
    [20_000, "menos de un minuto"],
  ])("RF-CF-12: a test of %i ms took «%s»", (ms, text) => {
    expect(durationText(ms)).toBe(text);
  });
});
