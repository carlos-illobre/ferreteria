// RF-TE-43: after charging, the cursor goes to Vender's search box; with none on the screen, nowhere.
import { afterEach, expect, it, vi } from "vitest";
import { finderWithCursor, toFinder, writeInFinder } from "./toFinder";

afterEach(() => void vi.unstubAllGlobals());

it("RF-TE-43: to the search box, if it is there", () => {
  const focus = vi.fn();
  const querySelector = vi.fn().mockReturnValueOnce({ focus }).mockReturnValueOnce(null);
  vi.stubGlobal("document", { querySelector });
  toFinder();
  toFinder();
  expect(focus).toHaveBeenCalledOnce();
});

it("RF-VE-15: what was typed under a window goes on in the search box, after what it had", () => {
  const finder = { value: "nor", focus: vi.fn(), dispatchEvent: vi.fn() };
  vi.stubGlobal("document", { querySelector: () => finder });
  const box = finderWithCursor() as HTMLInputElement;
  writeInFinder(box, "");
  expect([finder.value, finder.dispatchEvent.mock.calls.length]).toEqual(["nor", 0]);
  writeInFinder(box, "ton 115");
  expect([finder.value, finder.focus.mock.calls.length]).toEqual(["norton 115", 2]);
  expect(finder.dispatchEvent).toHaveBeenCalledOnce();
});
