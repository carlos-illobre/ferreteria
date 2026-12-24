// RF-PN-13, RNF-30: a diagram's name and description, and the reference to a diagram at a version.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { diagramDraftSchema, diagramRefSchema, shownText } from "./diagramSchemas";

describe("diagramDraftSchema", () => {
  it("RF-PN-13: the name is required and trimmed; the description may be empty", () => {
    expect(v.parse(diagramDraftSchema, { name: "  Venta  ", description: "" })).toEqual({
      name: "Venta",
      description: "",
    });
    expect(v.safeParse(diagramDraftSchema, { name: "  ", description: "" }).success).toBe(false);
  });

  it("RF-PN-13: a name of 80 letters and a description of 300 fit; one more does not", () => {
    const fits = { name: "a".repeat(80), description: "b".repeat(300) };
    expect(v.safeParse(diagramDraftSchema, fits).success).toBe(true);
    expect(v.safeParse(diagramDraftSchema, { ...fits, name: "a".repeat(81) }).success).toBe(false);
    expect(v.safeParse(diagramDraftSchema, { ...fits, description: "b".repeat(301) }).success).toBe(false);
  });
});

describe("S6 SRV-8: characters a name may not have", () => {
  const isFine = (name: string, description = ""): boolean =>
    v.safeParse(diagramDraftSchema, { name, description }).success;

  it.each([
    ["a line break", "Venta\nMostrador"],
    ["a control character", "Venta\u0000"],
    ["a character that turns the text around", "Venta\u202Eatnev"],
    ["only an invisible character", "\u200B"],
    ["an invisible character inside", "Ven\u200Bta"],
    ["no letter nor number", "^"],
  ])("S6 SRV-8 RF-PN-13: a name with %s is refused", (_, name) => {
    expect(isFine(name)).toBe(false);
  });

  it("S6 SRV-8 RF-PN-13: names people write pass; a description may break lines but not turn the text around", () => {
    expect(isFine("Recepción de mercadería")).toBe(true);
    expect(isFine("Pedido #2 (urgente)")).toBe(true);
    expect(isFine("Caja 🧾")).toBe(true);
    expect(isFine("Venta", "Primero\nDespués")).toBe(true);
    expect(isFine("Venta", "\u202Eatnev")).toBe(false);
    expect(isFine("Venta", "\u0007")).toBe(false);
  });
});

describe("S6 SRV-8: what the form takes away while it is typed or pasted", () => {
  it("S6 SRV-8 RF-PN-13: the invisible, reversing and control characters go; a name's line break becomes a space", () => {
    expect(shownText("Ven\u200Bta\u202E\u0007")).toBe("Venta");
    expect(shownText("Venta\nMostrador")).toBe("Venta Mostrador");
    expect(shownText("Primero\nDespués\u200B", { keepsLines: true })).toBe("Primero\nDespués");
    expect(v.is(diagramDraftSchema, { name: shownText("Ven\u200Bta"), description: "" })).toBe(true);
  });
});

describe("diagramRefSchema", () => {
  it("RNF-30: an id up to 100 letters and a whole version from 0", () => {
    expect(v.safeParse(diagramRefSchema, { id: "d1", version: 0 }).success).toBe(true);
    expect(v.safeParse(diagramRefSchema, { id: "", version: 0 }).success).toBe(false);
    expect(v.safeParse(diagramRefSchema, { id: "a".repeat(101), version: 0 }).success).toBe(false);
    expect(v.safeParse(diagramRefSchema, { id: "d1", version: 1.5 }).success).toBe(false);
    expect(v.safeParse(diagramRefSchema, { id: "d1", version: -1 }).success).toBe(false);
  });
});
