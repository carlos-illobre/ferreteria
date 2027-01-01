// Administración shows every parameter of the catalogue once, with its initial value, minimum and maximum (RF-CF-04).
import { expect, it } from "vitest";
import { paramCatalog } from "./paramCatalog";
import { paramGroups } from "./paramGroups";

it("RF-CF-04: every parameter of the catalogue is shown once, with its initial value, minimum and maximum", () => {
  const cells = paramGroups
    .flatMap(({ blocks }) => blocks)
    .flatMap((block) => (block.type === "value" ? [block.cell] : block.type === "rows" ? block.cells : []));
  expect(cells.map(({ id }) => id).sort()).toEqual(Object.keys(paramCatalog).sort());
  const shown = Object.fromEntries(
    cells.map(({ id, initial, min, max, decimals }) => [
      id,
      {
        initial,
        ...(min !== undefined && { min }),
        ...(max !== undefined && { max }),
        ...(decimals && { decimals }),
      },
    ]),
  );
  expect(shown).toEqual(paramCatalog);
});

it("RF-CF-04: every value of a set says its unit", () => {
  const units = paramGroups
    .flatMap(({ blocks }) => blocks)
    .flatMap((block) => (block.type === "rows" ? block.cells : []))
    .map(({ id, unit }) => [id, unit]);
  expect(Object.fromEntries(units)).toMatchObject({ pcts0: "%", pay5: "%", step0: "m", step1: "kg" });
});
