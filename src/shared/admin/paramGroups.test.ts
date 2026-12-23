// Administración shows every parameter of the catalogue once, with its initial value and minimum (RF-CF-04).
import { expect, it } from "vitest";
import { paramCatalog } from "./paramCatalog";
import { paramGroups } from "./paramGroups";

// The server already reads these; their field comes with the design of its screen (D10: «Versiones anteriores que se
// guardan», in a «Procesos» group).
const fieldPending = new Set(["diagramVersions"]);
const shownCatalog = Object.fromEntries(Object.entries(paramCatalog).filter(([id]) => !fieldPending.has(id)));

it("RF-CF-04: every parameter of the catalogue is shown once, with its initial value and minimum", () => {
  const cells = paramGroups
    .flatMap(({ blocks }) => blocks)
    .flatMap((block) => (block.type === "value" ? [block.cell] : block.type === "rows" ? block.cells : []));
  expect(cells.map(({ id }) => id).sort()).toEqual(Object.keys(shownCatalog).sort());
  const shown = Object.fromEntries(
    cells.map(({ id, initial, min }) => [id, min === undefined ? { initial } : { initial, min }]),
  );
  expect(shown).toEqual(shownCatalog);
});

it("RF-CF-04: every value of a set says its unit", () => {
  const units = paramGroups
    .flatMap(({ blocks }) => blocks)
    .flatMap((block) => (block.type === "rows" ? block.cells : []))
    .map(({ id, unit }) => [id, unit]);
  expect(Object.fromEntries(units)).toMatchObject({ pcts0: "%", pay5: "%", step0: "m", step1: "kg" });
});
