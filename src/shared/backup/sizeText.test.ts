// CU-20 RF-CF-12: how much a copy takes, as Drive says it.
import { expect, it } from "vitest";
import { sizeText } from "./sizeText";

it.each([
  [12_870_000, "12,9 MB"],
  [48_000_000, "48 MB"],
  [128_400_000, "128 MB"],
  [1_420_000_000, "1,4 GB"],
])("RF-CF-12: %i bytes take «%s» in Drive", (bytes, text) => {
  expect(sizeText(bytes)).toBe(text);
});
