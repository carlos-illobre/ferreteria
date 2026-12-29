// RF-RS-09: a CUIL or CUIT is checked with its last digit. Every number here is invented.
import { describe, expect, it } from "vitest";
import { isTaxId } from "./isTaxId";

describe("isTaxId", () => {
  it.each(["27-00000001-4", "20-00000002-8", "30-00000001-5", "27000000014", "20-00000006-0"])(
    "RF-RS-09: takes %s",
    (text) => {
      expect(isTaxId(text)).toBe(true);
    },
  );

  it.each([
    ["another last digit", "27-00000001-5"],
    ["two digits swapped", "72-00000001-4"],
    ["a digit short", "27-0000001-4"],
    ["letters", "27-0000000A-4"],
    ["nothing", ""],
    ["a dash out of place", "270-0000001-4"],
    ["zeros", "00-00000000-0"],
    ["a prefix ARCA does not give, though its digit closes", "21-00000001-6"],
    ["a number no digit closes: ARCA gives another prefix", "20-00000001-0"],
  ])("RF-RS-09: refuses %s", (_, text) => {
    expect(isTaxId(text)).toBe(false);
  });
});
