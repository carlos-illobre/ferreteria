// RF-SC-11: the hours without internet are in Administración only where the function is.
import { expect, it } from "vitest";
import { shownParamGroups } from "./shownParamGroups";

const names = (isBuilt: boolean): string[] =>
  shownParamGroups(isBuilt).flatMap(({ blocks }) =>
    blocks.flatMap((block) => (block.type === "value" ? [block.cell.name] : [])),
  );

it("RF-SC-11: only with the function in the build; the rest does not change", () => {
  expect(names(true)).toContain("Vender sin internet hasta");
  expect(names(false)).toEqual(names(true).filter((name) => name !== "Vender sin internet hasta"));
});
