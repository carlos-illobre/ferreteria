// ADR-0007, ADR-0014: the mode and palette fade, the only View Transition. A new transition cuts the running one, so
// the changes made while one runs wait and go together in the next; without motion, a change shows at once.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface Transition {
  ready: Promise<void>;
  finished: Promise<void>;
  end: () => void;
}
interface Page {
  dataset: DOMStringMap;
  isReduced: boolean;
  transitions: Transition[];
  isSupported: boolean;
}

// A transition that applies its update at once and finishes (or fails) when the test says.
const transitionOf = (update: () => void, isCut: boolean): Transition => {
  update();
  let end = (): void => undefined;
  const finished = new Promise<void>((resolve, reject) => {
    end = isCut ? () => reject(new Error("cut")) : resolve;
  });
  return { ready: isCut ? Promise.reject(new Error("cut")) : Promise.resolve(), finished, end };
};

const openPage = (page: Page, isCut = false): void => {
  const startViewTransition = (update: () => void): Transition => {
    const transition = transitionOf(update, isCut);
    page.transitions.push(transition);
    return transition;
  };
  vi.stubGlobal("document", {
    documentElement: { dataset: page.dataset },
    ...(page.isSupported ? { startViewTransition } : {}),
  });
  vi.stubGlobal("window", { matchMedia: () => ({ matches: page.isReduced }) });
};

const newPage = (changes: Partial<Page> = {}): Page => ({
  dataset: {},
  isReduced: false,
  transitions: [],
  isSupported: true,
  ...changes,
});

const loadFade = async (): Promise<(update: () => void) => void> => (await import("./fade")).fade;
const settle = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

describe("fade", () => {
  it("ADR-0007: the change goes inside one View Transition", async () => {
    const page = newPage();
    openPage(page);
    const update = vi.fn();
    (await loadFade())(update);
    expect([page.transitions.length, update.mock.calls.length]).toEqual([1, 1]);
  });

  it("ADR-0007: the changes made while a fade runs go together in the next one", async () => {
    const page = newPage();
    openPage(page);
    const fade = await loadFade();
    const seen: string[] = [];
    fade(() => seen.push("dark"));
    fade(() => seen.push("clay"));
    fade(() => seen.push("light"));
    expect([page.transitions.length, seen]).toEqual([1, ["dark"]]);
    page.transitions[0]?.end();
    await settle();
    expect([page.transitions.length, seen]).toEqual([2, ["dark", "clay", "light"]]);
    page.transitions[1]?.end();
    await settle();
    expect(page.transitions.length).toBe(2);
  });

  it("ADR-0007: a cut fade still lets the waiting changes through, without an error", async () => {
    const page = newPage();
    openPage(page, true);
    const fade = await loadFade();
    const later = vi.fn();
    fade(() => undefined);
    fade(later);
    page.transitions[0]?.end();
    await settle();
    expect([page.transitions.length, later.mock.calls.length]).toEqual([2, 1]);
  });

  it.each([
    ["a browser without View Transitions", newPage({ isSupported: false })],
    ["«Animaciones» off (RF-CF-01)", newPage({ dataset: { motion: "off" } })],
    ["the system's reduced motion (ADR-0014)", newPage({ isReduced: true })],
  ])("ADR-0014: with %s the change shows at once", async (_, page) => {
    openPage(page);
    const update = vi.fn();
    (await loadFade())(update);
    expect([page.transitions.length, update.mock.calls.length]).toEqual([0, 1]);
  });
});
