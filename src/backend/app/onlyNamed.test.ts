// ADR-0034 §4: the customer or supplier a photo names, and never one of several.
import { expect, it } from "vitest";
import { onlyNamed } from "./onlyNamed";

const ours = ["Juan Gómez", "Juan Pérez", "Electricidad Don Tito", "ERPA", "Ana", "Ana Ruiz", "-"].map(
  (name) => ({
    name,
  }),
);

it.each([
  ["don tito", "Electricidad Don Tito"],
  ["Juan Perez", "Juan Pérez"],
  // Two are called so, or only a letter was read.
  ["Juan", null],
  ["J", null],
  // The same name rules over the longer one.
  ["ana", "Ana"],
  ["Otro", null],
  // Not on the list, though one of ours has part of the name.
  ["Ana Pérez", null],
  ["  ", null],
  ["-", null],
  [null, null],
])("ADR-0034 §4: «%s» names %s", (read, name) => {
  expect(onlyNamed(read, ours)?.name ?? null).toBe(name);
});

it("ADR-0034 §4: a supplier is also named with more than its name", () => {
  expect(onlyNamed("ERPA S.R.L.", ours, { isPartOfRead: true })?.name).toBe("ERPA");
  expect(onlyNamed("***", ours, { isPartOfRead: true })).toBeNull();
});
