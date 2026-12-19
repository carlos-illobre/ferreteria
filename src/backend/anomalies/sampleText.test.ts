// ADR-0025 §3, RF-LP-02: a product's text that stays in a parser's sample loses what names a person or a place
// inside it. Every name here is invented.
import { describe, expect, it } from "vitest";
import { sampleInventor } from "./sampleInventor";
import { sampleText } from "./sampleText";

describe("a kept text of a parser's sample (ADR-0025 §3)", () => {
  it("RF-LP-02: it keeps its words up to a person or a place named inside it; from there on, it is invented", () => {
    const inventor = sampleInventor(() => 0);
    const kept = (text: string): string => sampleText.kept(text, inventor);
    expect(kept("Tarugo 8 mm - vendedor Juan Pérez")).toBe("Tarugo 8 mm - vendedor Persona 1");
    expect(kept("Pinza, retirar en domicilio Calle Falsa 123")).toBe(
      "Pinza, retirar en domicilio Calle Calle 1 200",
    );
    expect(kept("Cable para teléfono, pedidos al 11-5555-0000")).toBe(
      "Cable para teléfono, pedidos al 20-0000-1111",
    );
  });
});
