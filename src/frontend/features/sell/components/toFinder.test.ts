// RF-TE-43: after charging, the cursor goes to Vender's search box; with none on the screen, nowhere.
import { afterEach, expect, it, vi } from "vitest";
import { toFinder } from "./toFinder";

afterEach(() => void vi.unstubAllGlobals());

it("RF-TE-43: to the search box, if it is there", () => {
  const focus = vi.fn();
  const querySelector = vi.fn().mockReturnValueOnce({ focus }).mockReturnValueOnce(null);
  vi.stubGlobal("document", { querySelector });
  toFinder();
  toFinder();
  expect(focus).toHaveBeenCalledOnce();
});
