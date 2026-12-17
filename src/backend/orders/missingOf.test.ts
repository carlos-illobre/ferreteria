// What a partly received order still waits for (CU-12, RF-CO-06).
import { describe, expect, it } from "vitest";
import type { OrderLine } from "@shared/orders/types";
import { missingOf } from "./missingOf";

const line = (name: string, quantity: number, received: number | null): OrderLine =>
  ({ name, quantity, received }) as OrderLine;

describe("missingOf", () => {
  it.each([
    {
      name: "RF-CO-06: one line short of one",
      lines: [line("Llave ajustable", 6, 5), line("Masilla", 2, 2)],
      missing: { text: "Falta 1 de 6: Llave ajustable", short: "Falta 1 de 6" },
    },
    {
      name: "RF-CO-06: one line, by the metre, nothing of it yet",
      lines: [line("Cable 2,5 mm²", 100.5, null)],
      missing: { text: "Faltan 100,5 de 100,5: Cable 2,5 mm²", short: "Faltan 100,5 de 100,5" },
    },
    {
      name: "RF-CO-06: several lines short",
      lines: [line("Llave", 6, 5), line("Masilla", 2, 0)],
      missing: { text: "Faltan 2 productos", short: "Faltan 2 productos" },
    },
    { name: "RF-CO-06: everything came", lines: [line("Llave", 6, 6)], missing: null },
  ])("$name", ({ lines, missing }) => {
    expect(missingOf(lines)).toEqual(missing);
  });
});
