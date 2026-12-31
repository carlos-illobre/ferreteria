// CU-26: Easter, against the days it was or will be.
import { expect, it } from "vitest";
import { easterOf } from "./easterOf";

it.each(["2024-03-31", "2025-04-20", "2026-04-05", "2027-03-28", "2030-04-21", "2038-04-25", "2285-03-22"])(
  "CU-26: %s is Easter Sunday",
  (day) => expect(easterOf(Number(day.slice(0, 4)))).toBe(day),
);
