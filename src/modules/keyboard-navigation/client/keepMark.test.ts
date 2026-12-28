// RF-TE-17 (ADR-0058 §2)
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, markedId, press, say, seen } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  draw(
    '<ul id="list"><li id="a" data-mark>A</li><li id="b" data-mark>B</li><li id="c" data-mark>C</li></ul>',
  );
  navigation = startNavigation({ isOn: () => true, say });
});
afterEach(() => navigation.stop());

const removeAndSee = async (...ids: string[]): Promise<string | undefined> => {
  for (const id of ids) byId(id).remove();
  await seen();
  return markedId();
};

describe("RF-TE-17: the mark is not lost", () => {
  it("goes to the row left in its place, and at the end to the last one", async () => {
    press("ArrowDown");
    press("ArrowDown");
    expect(await removeAndSee("b")).toBe("c");
    expect(await removeAndSee("c")).toBe("a");
  });

  it("follows its row when the list changes order", async () => {
    press("ArrowDown");
    byId("list").append(byId("a"));
    await seen();
    expect(markedId()).toBe("a");
  });

  it("with no row left, or with its whole list gone, nothing is marked", async () => {
    press("ArrowDown");
    expect(await removeAndSee("a", "b", "c")).toBeUndefined();
    draw('<ul id="list"><li id="a" data-mark>A</li></ul><p id="other" data-mark>Other</p>');
    press("ArrowDown");
    expect(await removeAndSee("list")).toBeUndefined();
  });

  it("another row that goes away changes nothing", async () => {
    press("ArrowDown");
    expect(await removeAndSee("c")).toBe("a");
  });
});
