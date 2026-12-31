// RF-TE-08, RF-TE-10 (ADR-0058 §2)
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, menuHtml, press, rowsHtml, host, seen } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
let isOn: boolean;
beforeEach(() => {
  isOn = true;
  draw(menuHtml + rowsHtml);
  navigation = startNavigation({ ...host, isOn: () => isOn });
});
afterEach(() => navigation.stop());

const focused = (): string | undefined => document.activeElement?.id;
const openWindow = async (inside: string, role = "dialog", id = "window"): Promise<void> => {
  document.body.insertAdjacentHTML("beforeend", `<div role="${role}" id="${id}">${inside}</div>`);
  await seen();
};
const closeWindow = async (id = "window"): Promise<void> => {
  byId(id).remove();
  await seen();
};
const buttons = '<button id="x">×</button><button id="more">More</button><button id="save">Save</button>';
const form = '<button id="x">×</button><input id="name" /><button id="save">Save</button>';

describe("RF-TE-08: Tab stays inside the window", () => {
  it("with no box, it goes round its buttons, both ways, and is the browser's in the middle", async () => {
    await openWindow(buttons);
    byId("save").focus();
    expect(press("Tab").defaultPrevented).toBe(true);
    expect(focused()).toBe("x");
    expect(press("Tab").defaultPrevented).toBe(false);
    press("Tab", null, { shiftKey: true });
    expect(focused()).toBe("save");
  });

  it("from behind, it goes in", async () => {
    byId("pay").focus();
    await openWindow(buttons);
    press("Tab");
    expect(focused()).toBe("x");
  });

  it("with nothing to reach inside, it stays", async () => {
    await openWindow('<p>Wait</p><button tabindex="-1">No</button>');
    expect(press("Tab").defaultPrevented).toBe(true);
  });

  it("without a window nor boxes it is the browser's", () => {
    byId("find").remove();
    expect(press("Tab").defaultPrevented).toBe(false);
  });
});

describe("RF-TE-10: opened with a key, the cursor goes in and comes back", () => {
  it("to its first box, and back to the box of before with its mark", async () => {
    byId("find").focus();
    press("ArrowDown");
    press("Enter");
    await openWindow(form);
    expect(focused()).toBe("name");
    expect(navigation.marked()).toBeNull();
    press("Escape");
    await closeWindow();
    expect(focused()).toBe("find");
    expect(navigation.marked()?.id).toBe("one");
  });

  it("asking something, to the button that does not do it", async () => {
    press("Enter");
    await openWindow('<button id="yes">Delete</button><button id="no" data-cancel>Cancel</button>');
    expect(focused()).toBe("no");
  });

  it("with neither, to the window itself, where Enter does nothing; Tab goes to its first button", async () => {
    press("Enter");
    await openWindow('<button id="yes">Delete</button>');
    expect(focused()).toBe("window");
    press("Tab");
    expect(focused()).toBe("yes");
  });

  it("if the page already put the cursor inside, it stays there, and comes back the same", async () => {
    byId("find").focus();
    press("Enter");
    document.body.insertAdjacentHTML("beforeend", `<div role="dialog" id="window">${form}</div>`);
    byId("save").focus();
    await seen();
    expect(focused()).toBe("save");
    await closeWindow();
    expect(focused()).toBe("find");
  });

  it("a window over another comes back to it; one that takes its place, to where the first was opened", async () => {
    byId("pay").focus();
    press("Enter");
    await openWindow(form);
    await openWindow('<input id="reason" />', "dialog", "second");
    expect(focused()).toBe("reason");
    await closeWindow("second");
    expect(focused()).toBe("name");
    byId("window").remove();
    await openWindow('<input id="other" />', "dialog", "third");
    expect(focused()).toBe("other");
    await closeWindow("third");
    expect(focused()).toBe("pay");
  });

  it("if Tab took the cursor on, out of it, it stays there", async () => {
    byId("find").focus();
    press("Enter");
    await openWindow('<button id="day">10</button>');
    byId("pay").focus();
    await closeWindow();
    expect(focused()).toBe("pay");
  });

  it("if what opened it is gone, the cursor stays loose", async () => {
    byId("pay").focus();
    press("Enter");
    await openWindow(form);
    byId("pay").remove();
    await closeWindow();
    expect(document.activeElement).toBe(document.body);
  });
});

describe("RF-TE-10: a menu", () => {
  const options = (chosen: string): string =>
    `<button id="cash" data-mark ${chosen}>Cash</button><button id="card" data-mark>Card</button>`;

  it("marks the chosen option, or the first, and the cursor stays in its box", async () => {
    byId("find").focus();
    press("ArrowDown");
    await openWindow(options(""), "menu");
    expect([navigation.marked()?.id, focused()]).toEqual(["cash", "find"]);
    await closeWindow();
    expect(navigation.marked()?.id).toBe("one");
    await openWindow(options("").replace('id="card"', 'id="card" aria-checked="true"'), "menu");
    expect(navigation.marked()?.id).toBe("card");
  });

  it("with nothing to mark, nothing is marked", async () => {
    press("Enter");
    await openWindow("<p>Empty</p>", "menu");
    expect(navigation.marked()).toBeNull();
  });
});

describe("RF-TE-02: opened with the mouse, or off, nothing moves", () => {
  it("the mouse", async () => {
    press("ArrowDown");
    byId("pay").dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await openWindow(form);
    expect(document.activeElement).toBe(document.body);
    await closeWindow();
  });

  it("off", async () => {
    press("Enter");
    isOn = false;
    await openWindow(form);
    expect(document.activeElement).toBe(document.body);
  });
});
