// Cases of changing one item of a list by its id (RF-VE-08 voids a sale; CU-12 saves a whole order).
import { describe, expect, it } from "vitest";
import { replaceById } from "./replaceById";

interface Row {
  id: string;
  note: string | null;
}

const rows: Row[] = [
  { id: "a", note: null },
  { id: "b", note: null },
];

describe("replaceById", () => {
  it("RF-VE-08: a patch changes only the item with that id; the others stay the same objects", () => {
    const changed = replaceById(rows, "b", { note: "Anulada" });
    expect(changed).toEqual([
      { id: "a", note: null },
      { id: "b", note: "Anulada" },
    ]);
    expect(changed[0]).toBe(rows[0]);
  });

  it("CU-12: a function puts the whole new item in its place", () => {
    const saved = { id: "a", note: "Enviado" };
    expect(replaceById(rows, "a", () => saved)).toEqual([saved, rows[1]]);
  });
});
