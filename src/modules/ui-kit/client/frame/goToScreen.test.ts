// ADR-0009: the menu, the tabs and the way back go to a screen by its id.
import { describe, expect, it, vi } from "vitest";
import { testScreens } from "./frameFixtures";
import { goToScreen } from "./goToScreen";

describe("goToScreen", () => {
  it("ADR-0009: goes to the path of the screen; an unknown id goes nowhere", () => {
    const navigate = vi.fn();
    const go = goToScreen(testScreens, navigate);
    go("no-such-screen");
    expect(navigate).not.toHaveBeenCalled();
    go("loans");
    expect(navigate.mock.calls).toEqual([["/loans"]]);
  });
});
