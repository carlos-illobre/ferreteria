// RF-VE-21 RF-TE-13: the keys of the box that is being spoken to, and right after it searched.
// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { enterSpoken, guardEnter, showEnd, toBoxFrom, watchBox } from "./boxWhileVoice";

let box: HTMLInputElement;
let other: HTMLInputElement;
// What the finder does with an Enter.
const pick = vi.fn<() => void>();
const press = (on: Element, key: string): void =>
  void on.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML =
    '<label data-field><input id="box" /><button></button></label><input id="other" />';
  box = document.querySelector("#box") as HTMLInputElement;
  other = document.querySelector("#other") as HTMLInputElement;
  for (const one of [box, other])
    one.addEventListener("keydown", ({ key }) => void (key === "Enter" && pick()));
  pick.mockClear();
});
afterEach(() => vi.useRealTimers());

it("RF-VE-21: what is written in it is taken before dropping what was being said", () => {
  const order: string[] = [];
  box.addEventListener("input", () => void order.push("taken"));
  const unwatch = watchBox(box, { finish: vi.fn<() => void>(), drop: () => void order.push("dropped") });
  box.dispatchEvent(new Event("input", { bubbles: true }));
  unwatch();
  expect(order).toEqual(["taken", "dropped"]);
});

it("RF-VE-21: Enter in the box ends it, and picks nothing; writing in it or Esc drops it; then nothing is watched", () => {
  const [finish, drop] = [vi.fn<() => void>(), vi.fn<() => void>()];
  const unwatch = watchBox(box, { finish, drop });
  press(box, "Enter");
  expect([finish.mock.calls.length, pick.mock.calls.length]).toEqual([1, 0]);
  press(other, "Enter");
  press(box, "a");
  other.dispatchEvent(new Event("input", { bubbles: true }));
  expect([finish.mock.calls.length, drop.mock.calls.length, pick.mock.calls.length]).toEqual([1, 0, 1]);
  box.dispatchEvent(new Event("input", { bubbles: true }));
  press(document.body, "Escape");
  expect(drop).toHaveBeenCalledTimes(2);
  unwatch();
  press(box, "Enter");
  expect([finish.mock.calls.length, pick.mock.calls.length]).toEqual([1, 2]);
});

it("RF-VE-21: once it searched the cursor is in the box, and an Enter meant to end it picks nothing for a moment", () => {
  document.querySelector("button")?.focus();
  enterSpoken(box);
  guardEnter(box);
  expect(document.activeElement).toBe(box);
  press(box, "Enter");
  expect(pick).not.toHaveBeenCalled();
  vi.advanceTimersByTime(600);
  press(box, "Enter");
  expect(pick).toHaveBeenCalledOnce();
});

it("RF-VE-21: from nowhere, the cursor goes to the box too; from another box it does not move", () => {
  (document.activeElement as HTMLElement | null)?.blur();
  enterSpoken(box);
  expect(document.activeElement).toBe(box);
  other.focus();
  enterSpoken(box);
  expect(document.activeElement).toBe(other);
});

it("RF-VE-21: the last words said are in sight when they do not fit", () => {
  vi.spyOn(box, "scrollWidth", "get").mockReturnValue(300);
  showEnd(box);
  vi.runAllTimers();
  expect(box.scrollLeft).toBe(300);
});

it("RF-VE-21 RF-TE-14: what is written right after is meant: its Enter counts", () => {
  guardEnter(box);
  press(box, "Enter");
  expect(pick).not.toHaveBeenCalled();
  box.dispatchEvent(new Event("input", { bubbles: true }));
  press(box, "Enter");
  expect(pick).toHaveBeenCalledOnce();
});

it("RF-VE-21 RF-TE-14: typed, or read by a barcode reader, on the microphone, it goes to the box", async () => {
  const button = document.querySelector("button") as HTMLButtonElement;
  const drop = vi.fn<() => void>();
  button.addEventListener("keydown", (event) => toBoxFrom(event, box, drop));
  box.value = "cinta";
  button.focus();
  press(button, "Enter");
  press(button, " ");
  button.dispatchEvent(new KeyboardEvent("keydown", { key: "s", altKey: true, bubbles: true }));
  expect([drop.mock.calls.length, document.activeElement]).toEqual([0, button]);
  press(button, "7");
  expect([drop.mock.calls.length, document.activeElement]).toEqual([1, box]);
  await Promise.resolve();
  // It takes the place of what the box had.
  expect([box.selectionStart, box.selectionEnd]).toEqual([0, 5]);
});
