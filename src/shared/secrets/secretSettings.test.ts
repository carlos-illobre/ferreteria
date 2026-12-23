// ADR-0049 §3.5, docs/analisis/inventario-de-numeros.md §3: the time the test of a secret may take is bounded, and
// starts within its bounds.
import { expect, it } from "vitest";
import { secretSettings } from "./secretSettings";

it("ADR-0049 §3.5: the test of a secret waits between 2 and 30 seconds, 10 at first", () => {
  expect(secretSettings.secretTestSeconds).toEqual({ initial: 10, min: 2, max: 30 });
  const { initial, min, max } = secretSettings.secretTestSeconds;
  expect(min <= initial && initial <= max).toBe(true);
});
