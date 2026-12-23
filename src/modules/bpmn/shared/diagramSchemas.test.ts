// RF-PN-13, RNF-30: a diagram's name and description, and the reference to a diagram at a version.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { diagramDraftSchema, diagramRefSchema } from "./diagramSchemas";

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

describe("diagramRefSchema", () => {
  it("RNF-30: an id up to 100 letters and a whole version from 0", () => {
    expect(v.safeParse(diagramRefSchema, { id: "d1", version: 0 }).success).toBe(true);
    expect(v.safeParse(diagramRefSchema, { id: "", version: 0 }).success).toBe(false);
    expect(v.safeParse(diagramRefSchema, { id: "a".repeat(101), version: 0 }).success).toBe(false);
    expect(v.safeParse(diagramRefSchema, { id: "d1", version: 1.5 }).success).toBe(false);
    expect(v.safeParse(diagramRefSchema, { id: "d1", version: -1 }).success).toBe(false);
  });
});
