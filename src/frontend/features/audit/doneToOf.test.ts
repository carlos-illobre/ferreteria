// RF-AU-19 (S4 UI-15): the value «Hecho a» picks is its kind, a colon and its id; an id may have colons of its own (a
// category is named by its name: «Luz: local»), so only the first colon parts them.
import { describe, expect, it } from "vitest";
import { doneToOf } from "./doneToOf";

describe("doneToOf", () => {
  it("S4 UI-15: the kind up to the first colon, the id all the rest; none, none", () => {
    expect(doneToOf("costCategory:Luz: local <b>&")).toEqual({ kind: "costCategory", id: "Luz: local <b>&" });
    expect(doneToOf("role:r1")).toEqual({ kind: "role", id: "r1" });
    expect(doneToOf(null)).toBeNull();
  });
});
