// What a screen may send for a role (RF-US-16, RF-US-26): a name up to 40 letters, a description up to 200.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { roleDraftSchema, withoutNameMarks } from "./roleSchemas";

const draft = { id: null, version: 0, name: "Caja", description: "", permissions: ["notes.view"] };

describe("roleDraftSchema", () => {
  it("RF-US-16: the name is required, trimmed; the description may be empty", () => {
    expect(v.parse(roleDraftSchema, { ...draft, name: "  Caja  " }).name).toBe("Caja");
    expect(v.safeParse(roleDraftSchema, { ...draft, name: "   " }).success).toBe(false);
  });

  it("RF-US-26: a name of 40 letters and a description of 200 fit; one more does not", () => {
    expect(
      v.safeParse(roleDraftSchema, { ...draft, name: "a".repeat(40), description: "b".repeat(200) }).success,
    ).toBe(true);
    expect(v.safeParse(roleDraftSchema, { ...draft, name: "a".repeat(41) }).success).toBe(false);
    expect(v.safeParse(roleDraftSchema, { ...draft, description: "b".repeat(201) }).success).toBe(false);
  });

  it("S4 UI-3: a name with marks that turn its direction or that do not show is refused: no role disguises another", () => {
    for (const name of ["Ventas\u202Etxt.nimdA", "Mostrador\u200B\u2060", "Caja\u2066", "Ca\uFEFFja"])
      expect(v.safeParse(roleDraftSchema, { ...draft, name }).success).toBe(false);
    expect(withoutNameMarks("Mos\u200Btra\u202Edor\u2069")).toBe("Mostrador");
  });
});
