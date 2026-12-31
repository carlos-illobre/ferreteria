// RF-RS-49: the pictures of a receipt's sheet leave the memory with its screen, also the ones that arrive once it was left.
import { afterEach, expect, it, vi } from "vitest";
import { createPageHold } from "./createPageHold";

const held = new Set<string>();
vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
  const address = `blob:${crypto.randomUUID()}`;
  held.add(address);
  return address;
});
vi.spyOn(URL, "revokeObjectURL").mockImplementation((address) => void held.delete(address));
afterEach(() => held.clear());
const pictures = [new Blob(["1"]), new Blob(["2"])];

it("RF-RS-49: held while they are seen, and gone when the screen is left", () => {
  const hold = createPageHold();
  expect(hold.keep(pictures)).toEqual([...held]);
  // Loaded again, only the last ones.
  const again = hold.keep(pictures);
  expect([...held]).toEqual(again);
  hold.release();
  expect(held.size).toBe(0);
});

it("RF-RS-49: the ones drawn once the screen was left are not kept", () => {
  const hold = createPageHold();
  hold.release();
  expect(hold.keep(pictures)).toEqual([]);
  expect(held.size).toBe(0);
});
