// RF-GE-18: the browser's full screen: asked for and left with what opened it, left by the person, and none where the device has none.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fillScreen } from "./fillScreen";

const page = Object.assign(new EventTarget(), {
  documentElement: {} as { requestFullscreen?: () => Promise<void> },
  fullscreenElement: null as unknown,
  exitFullscreen: vi.fn(() => Promise.resolve()),
});
const change = (element: unknown): void => {
  page.fullscreenElement = element;
  page.dispatchEvent(new Event("fullscreenchange"));
};
// What was promised has been answered.
const settle = (): Promise<void> => new Promise((done) => setImmediate(done));

beforeEach(() => {
  page.documentElement = { requestFullscreen: vi.fn(() => Promise.resolve()) };
  page.fullscreenElement = null;
  vi.stubGlobal("document", page);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("RF-GE-18: it fills the screen, and closing leaves it", async () => {
  const onLeft = vi.fn();
  const leave = fillScreen(onLeft);
  await settle();
  change(page.documentElement);
  leave();
  await settle();
  change(null);
  expect(page.documentElement.requestFullscreen).toHaveBeenCalledOnce();
  expect(page.exitFullscreen).toHaveBeenCalledOnce();
  expect(onLeft).not.toHaveBeenCalled();
});

it("RF-GE-18: Esc is the browser's there: leaving the full screen says so", async () => {
  const onLeft = vi.fn();
  fillScreen(onLeft);
  await settle();
  change(page.documentElement);
  change(null);
  expect(onLeft).toHaveBeenCalledOnce();
});

it("RF-GE-18: the end of the one before, still leaving, does not close the new one", async () => {
  const onLeft = vi.fn();
  fillScreen(onLeft);
  change(null);
  await settle();
  expect(onLeft).not.toHaveBeenCalled();
});

it("RF-GE-18: closed before the screen was full, it does not stay full", async () => {
  fillScreen(vi.fn())();
  await settle();
  expect(page.exitFullscreen).toHaveBeenCalledOnce();
});

it("RF-GE-18: refused, or on a device without it, there is nothing to leave and nothing fails", async () => {
  page.documentElement = { requestFullscreen: () => Promise.reject(new Error("refused")) };
  fillScreen(vi.fn())();
  page.documentElement = {};
  fillScreen(vi.fn())();
  await settle();
  expect(page.exitFullscreen).not.toHaveBeenCalled();
});

it("RF-GE-18: already left by the person, closing fails nothing", async () => {
  page.exitFullscreen.mockRejectedValueOnce(new Error("not full"));
  fillScreen(vi.fn())();
  await expect(settle()).resolves.toBeUndefined();
});
