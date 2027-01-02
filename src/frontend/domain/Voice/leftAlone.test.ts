// RF-VE-21 RNF-14: what stops listening at once.
// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { onLeftAlone } from "./leftAlone";

let stop: ReturnType<typeof vi.fn<() => void>>;
let unwatch: () => void;
const watch = (button: string): void => {
  unwatch = onLeftAlone(document.querySelector(button) as Element, stop);
};
const settle = (): Promise<void> => new Promise((done) => setTimeout(done));
const open = (html: string): void => document.body.insertAdjacentHTML("beforeend", html);

beforeEach(() => {
  document.body.innerHTML = '<div id="app"><button id="page"></button></div>';
  stop = vi.fn<() => void>();
});
afterEach(() => unwatch());

it("RNF-14: the page hidden or left; not in sight again", () => {
  watch("#page");
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(stop).not.toHaveBeenCalled();
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(stop).toHaveBeenCalledTimes(1);
  dispatchEvent(new Event("pagehide"));
  expect(stop).toHaveBeenCalledTimes(2);
  hidden.mockRestore();
});

it("RF-VE-21: a window that opens, the camera's too; not one that is closing, nor a notice", async () => {
  watch("#page");
  open('<p role="status">Guardado</p>');
  open('<div inert><div role="dialog"></div></div>');
  await settle();
  expect(stop).not.toHaveBeenCalled();
  open('<div role="dialog" aria-label="Escanear"></div>');
  await settle();
  expect(stop).toHaveBeenCalledOnce();
});

it("RF-VE-21: in a window, its own does not count; another over it does", async () => {
  open('<div role="dialog"><button id="inside"></button></div>');
  watch("#inside");
  open("<i></i>");
  await settle();
  expect(stop).not.toHaveBeenCalled();
  open('<div role="dialog"></div>');
  await settle();
  expect(stop).toHaveBeenCalledOnce();
});

it("once it ended, nothing is watched", async () => {
  watch("#page");
  unwatch();
  dispatchEvent(new Event("pagehide"));
  open('<div role="dialog"></div>');
  await settle();
  expect(stop).not.toHaveBeenCalled();
});
