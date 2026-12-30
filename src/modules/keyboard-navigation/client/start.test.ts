// RF-TE-13, RF-TE-41 (CU-24, ADR-0058 §2)
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { byId, draw, markedId, press, host, seen } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  navigation = startNavigation(host);
});
afterEach(() => navigation.stop());

// Presses each key and says what was marked after it.
const walk = (...keys: string[]): (string | undefined)[] =>
  keys.map((key) => {
    press(`Arrow${key}`);
    return markedId();
  });

describe("RF-TE-13, RF-TE-41: where the mark starts by itself", () => {
  const missing = `<li id="glue" data-mark data-mark-whole>Glue
    <span role="radiogroup" data-mark-start><button id="r300" role="radio">300</button>
    <button id="r200" role="radio">200</button></span></li>`;
  const later = (ms: number): void =>
    void vi.spyOn(performance, "now").mockReturnValue(performance.now() + ms);
  afterEach(() => void vi.restoreAllMocks());

  it("on what is missing, as it comes by a key; for a moment it takes no Enter, and then goes on from its row", async () => {
    const clicks = draw('<input id="find" type="search" /><ul></ul>');
    byId("find").focus();
    press("Enter");
    document.querySelector("ul")?.insertAdjacentHTML("beforeend", missing);
    await seen();
    expect([markedId(), document.activeElement?.id]).toEqual(["r300", "find"]);
    press("Enter");
    expect(clicks).toEqual([]);
    walk("Right");
    press("Enter");
    expect([clicks, markedId()]).toEqual([["r200"], "glue"]);
  });

  it("it is a stop of its own, under its row", async () => {
    draw(`<ul>${missing}</ul><button id="charge">Charge</button>`);
    expect(walk("Down", "Down", "Down", "Up", "Up")).toEqual(["glue", "r300", "charge", "r300", "glue"]);
  });

  it("an Enter after that moment is a person's", async () => {
    const clicks = draw("<ul></ul>");
    press("Enter");
    document.querySelector("ul")?.insertAdjacentHTML("beforeend", missing);
    await seen();
    later(700);
    press("Enter");
    expect(clicks).toEqual(["r300"]);
  });

  it("not with the mouse, nor behind a window", async () => {
    draw("<ul></ul>");
    document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    document.querySelector("ul")?.insertAdjacentHTML("beforeend", missing);
    await seen();
    expect(markedId()).toBeUndefined();
    draw('<ul></ul><div role="dialog">Wait</div>');
    press("Enter");
    document.querySelector("ul")?.insertAdjacentHTML("beforeend", missing);
    await seen();
    expect(markedId()).toBeUndefined();
  });

  it("the button that opened a window and is off when it closes has no mark, nor when it can be used again", async () => {
    draw('<p id="one" data-mark>One</p><button id="pay">Pay</button>');
    walk("Down", "Down");
    press("Enter");
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div role="dialog" id="w"><button data-mark-start>Yes</button></div>',
    );
    await seen();
    byId("w").remove();
    byId<HTMLButtonElement>("pay").disabled = true;
    await seen();
    byId<HTMLButtonElement>("pay").disabled = false;
    expect(document.querySelector("[data-marked]")).toBeNull();
  });

  it("in a window, there instead of its first box", async () => {
    draw("<p>Page</p>");
    press("Enter");
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div role="dialog" id="w"><input /><button id="charge" data-mark-start>Charge</button></div>',
    );
    await seen();
    expect([markedId(), document.activeElement?.id]).toEqual(["charge", "w"]);
  });
});
