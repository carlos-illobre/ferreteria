// Cases of a customer's initials (RF-CC-01).
import { expect, it } from "vitest";
import { initialsOf } from "./initialsOf";

it.each([
  ["Plomería Ruiz", "PR"],
  ["Club Social Villa Norte", "CS"],
  ["metalúrgica", "M"],
])("RF-CC-01: «%s» shows «%s» without a logo", (name, initials) => {
  expect(initialsOf(name)).toBe(initials);
});
