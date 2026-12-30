// RF-TE-19 (ADR-0058 §2)
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, host, menuHtml, press } from "./pageFixtures";
import { type MoreItem, moreItems } from "./moreItems";
import type { More } from "./moreOf";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
let drawn: (More & { items: MoreItem[] })[];
beforeEach(() => {
  drawn = [];
  navigation = startNavigation({
    ...host,
    drawMore: (more) => void drawn.push({ ...more, items: moreItems(more.buttons) }),
  });
});
afterEach(() => navigation.stop());

const html = `${menuHtml}
  <button id="help" data-more>Help</button>
  <ul>
    <li id="row" data-mark>
      <button id="photo" data-more aria-label="Ver la foto">img</button>
      <button id="code" data-more>Vincular código</button>
      <button id="half" data-more="Margin 50 %" role="radio" aria-checked="false">50</button>
      <button id="double" data-more="Margin 100 %" role="radio" aria-checked="true">100</button>
      <button id="gone" data-more data-danger>Vv</button>
      <button id="off" data-more disabled>Off</button>
      <button id="own">With its own key</button>
    </li>
    <li id="bare" data-mark>Bare</li>
  </ul>`;
const letters = (): string[] | undefined => drawn[0]?.items.map(({ name, letter }) => `${letter} ${name}`);

describe("RF-TE-19: more of the marked row", () => {
  it("lists the buttons it already has, with a letter of their name; the options of a group, numbered", () => {
    draw(html);
    press("ArrowDown");
    navigation.openMore();
    expect(letters()).toEqual([
      "V Ver la foto",
      "I Vincular código",
      "1 Margin 50 %",
      "2 Margin 100 %",
      "A Vv",
    ]);
    expect([drawn[0]?.row?.id, drawn[0]?.near.id]).toEqual(["row", "row"]);
    expect(drawn[0]?.items.map(({ isOn, isDanger }) => [isOn, isDanger])).toEqual([
      [false, false],
      [false, false],
      [false, false],
      [true, false],
      [false, true],
    ]);
  });

  it("choosing one clicks its button", () => {
    const clicks = draw(html);
    press("ArrowDown");
    navigation.openMore();
    drawn[0]?.items[1]?.run();
    expect(clicks).toEqual(["code"]);
  });

  it("what is gone, off or saving since the list opened does nothing", () => {
    const clicks = draw(html);
    press("ArrowDown");
    navigation.openMore();
    byId("photo").remove();
    byId("code").setAttribute("aria-busy", "true");
    byId("half").setAttribute("disabled", "");
    for (const { run } of drawn[0]?.items.slice(0, 3) ?? []) run();
    expect(clicks).toEqual([]);
  });

  it("choosing a box takes the cursor to it", () => {
    draw('<p id="line" data-mark><input id="discount" data-more="Discount" /></p>');
    press("ArrowDown");
    navigation.openMore();
    drawn[0]?.items[0]?.run();
    expect(document.activeElement?.id).toBe("discount");
  });

  it("with no row marked, or in the menu, those of the page", () => {
    draw(html);
    navigation.openMore();
    press("ArrowLeft");
    navigation.openMore();
    expect(drawn.map(({ near }) => near.id)).toEqual(["help", "help"]);
    expect(drawn.map(({ row, items }) => [row, items.map(({ name }) => name)])).toEqual([
      [null, ["Help"]],
      [null, ["Help"]],
    ]);
  });

  it("a row with nothing more opens nothing, nor does it over something open", () => {
    draw(html);
    press("ArrowUp");
    navigation.openMore();
    press("ArrowUp");
    document.body.insertAdjacentHTML("beforeend", '<div role="menu"></div>');
    navigation.openMore();
    expect(drawn).toEqual([]);
  });

  it("with every letter taken, an action goes without one", () => {
    draw(`<p data-mark>${"<button data-more>A</button>".repeat(27)}</p>`);
    press("ArrowDown");
    navigation.openMore();
    expect(letters()?.at(25)).toBe("Z A");
    expect(letters()?.at(26)).toBe(" A");
  });
});
