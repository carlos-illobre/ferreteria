// The parameters the screen shows are the catalogue's, with its initial values and minimums (RF-CF-04).
import { expect, it } from "vitest";
import { paramCatalog } from "@shared/admin/paramCatalog";
import { paramGroups } from "./params";

it("RF-CF-04: Administración shows every parameter of the catalogue, with its initial value and minimum", () => {
  const cells = paramGroups
    .flatMap(({ blocks }) => blocks)
    .flatMap((block) => (block.type === "value" ? [block.cell] : block.type === "rows" ? block.cells : []));
  const shown = Object.fromEntries(
    cells.map(({ id, initial, min }) => [id, min === undefined ? { initial } : { initial, min }]),
  );
  expect(shown).toEqual(paramCatalog);
});
