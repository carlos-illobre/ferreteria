// RF-TE-16 (ADR-0058 §2): what uses the keys itself keeps them.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, host, markedId, press, rowsHtml } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  navigation = startNavigation(host);
  draw(`${rowsHtml}<div data-own-keys><button id="step">A step</button></div>`);
  byId("step").focus();
});
afterEach(() => navigation.stop());

describe("RF-TE-16: a drawing with its own keys", () => {
  it("keeps the arrows, and an Enter right after a letter or held", () => {
    press("ArrowDown");
    expect(markedId()).toBeUndefined();
    press("t");
    expect(press("Enter").defaultPrevented).toBe(false);
    expect(press("Enter", null, { repeat: true }).defaultPrevented).toBe(false);
  });

  it("an Esc it has no use for takes the cursor out; then the arrows are the mark's", () => {
    byId("step").onkeydown = (event) => event.preventDefault();
    press("Escape");
    expect(document.activeElement?.id).toBe("step");
    byId("step").onkeydown = null;
    press("Escape");
    expect(document.activeElement).toBe(document.body);
    press("ArrowDown");
    expect(markedId()).toBe("one");
  });
});
