// ADR-0034 §4: the customer or supplier a photo names, and never one of several.
import { expect, it } from "vitest";
import { onlyNamed } from "./onlyNamed";

const ours = ["Juan Gómez", "Juan Pérez", "Electricidad Don Tito", "ERPA", "Ana", "Ana Ruiz"].map((name) => ({
  name,
}));

it.each([
  ["don tito", "Electricidad Don Tito"],
  ["ERPA S.R.L.", "ERPA"],
  ["Juan Perez", "Juan Pérez"],
  // Two are called so, or only a letter was read.
  ["Juan", null],
  ["J", null],
  // The same name rules over the longer one.
  ["ana", "Ana"],
  ["Otro", null],
  ["  ", null],
  ["-", null],
  [null, null],
])("ADR-0034 §4: «%s» names %s", (read, name) => {
  expect(onlyNamed(read, ours)?.name ?? null).toBe(name);
});
