// @vitest-environment happy-dom
// RF-GE-18: back closes what covers the window, and the screen under it stays.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { backCloses } from "./backCloses";

const back = vi.fn();
// What the browser does when it goes back: the entry before, and it says so.
const goBack = (state: unknown): void => {
  history.replaceState(state, "");
  dispatchEvent(new PopStateEvent("popstate"));
};

beforeEach(() => {
  history.replaceState({ at: 3 }, "");
  vi.spyOn(history, "back").mockImplementation(back);
});
afterEach(() => vi.restoreAllMocks());

it("RF-GE-18: back closes it, and nothing more is gone back", () => {
  const onBack = vi.fn();
  const close = backCloses(onBack);
  expect(history.state).toEqual({ at: 3, isOver: true });
  goBack({ at: 3 });
  expect(onBack).toHaveBeenCalledOnce();
  close();
  expect(back).not.toHaveBeenCalled();
});

it("RF-GE-18: closed any other way, its entry goes too, and it hears back no more", () => {
  const onBack = vi.fn();
  backCloses(onBack)();
  expect(back).toHaveBeenCalledOnce();
  goBack(null);
  expect(onBack).not.toHaveBeenCalled();
});

it("RF-GE-18: opened again while the one before was still leaving, it stays open", () => {
  const onBack = vi.fn();
  const close = backCloses(onBack);
  goBack({ at: 3, isOver: true });
  expect(onBack).not.toHaveBeenCalled();
  close();
});

it("RF-EM-04: one that asks before closing stays, and the next back is its own too", () => {
  const onBack = vi.fn(() => true);
  const close = backCloses(onBack);
  goBack({ at: 3 });
  expect(history.state).toEqual({ at: 3, isOver: true });
  goBack({ at: 3 });
  expect(onBack).toHaveBeenCalledTimes(2);
  close();
  expect(back).toHaveBeenCalledOnce();
});
