// @vitest-environment happy-dom
// RF-TE-05: what is seen where it is drawn, and what a list has scrolled out of sight.
import { afterEach, expect, it } from "vitest";
import { isInSight } from "./isInSight";

const sees = (what: string | null): void => {
  document.elementFromPoint = () => (what ? document.querySelector(what) : null);
};
const row = (): Element => {
  document.body.innerHTML = `<main><div id="list" style="overflow-y: auto"><p id="row"><b id="name">Row</b></p></div><i></i></main>`;
  return document.querySelector("#row") as Element;
};
afterEach(() => {
  document.body.innerHTML = "";
});

it.each([
  ["itself", "#row", true],
  ["something of its own", "#name", true],
  ["the list it is in", "#list", true],
  ["the page behind the list, that cuts it", "main", false],
  ["something else over it", "i", false],
  ["nothing: it is out of the window", null, false],
])("RF-TE-05: where it is drawn there is %s", (_, what, isSeen) => {
  const one = row();
  sees(what);
  expect(isInSight(one)).toBe(isSeen);
});

it("RF-TE-05: without a list around, the page behind is where it is", () => {
  document.body.innerHTML = `<main><button>Save</button></main>`;
  sees("main");
  expect(isInSight(document.querySelector("button") as Element)).toBe(true);
});
