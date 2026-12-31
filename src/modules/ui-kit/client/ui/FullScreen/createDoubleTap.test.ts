// RF-GE-18: a double click or a double tap.
import { expect, it, vi } from "vitest";
import { createDoubleTap } from "./createDoubleTap";

it.each([
  ["two in a row", [1000, 1200], 1],
  ["two apart", [1000, 1600], 0],
  ["a third one starts again", [1000, 1200, 1400], 1],
  ["two doubles", [1000, 1200, 1400, 1600], 2],
])("RF-GE-18: %s", (_, times, doubles) => {
  const onDouble = vi.fn();
  const tap = createDoubleTap(onDouble);
  for (const timeStamp of times) tap({ timeStamp });
  expect(onDouble).toHaveBeenCalledTimes(doubles);
});
