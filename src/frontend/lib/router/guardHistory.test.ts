// RF-GE-13: the changes of screen and the browser's back and forward, over an invented history that answers later, as
// the browser's does.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { guardHistory, type HistoryGuard } from "./guardHistory";
import { leaveGuard } from "./leaveGuard";

interface Entry {
  path: string;
  state: unknown;
}

let entries: Entry[];
let at: number;
let guard: HistoryGuard;
let isDirty: boolean;
let shown: string;
let takeBack: () => void;

const pathname = (): string => entries[at]?.path ?? "";
const pop = (isTrusted = true): void => {
  const stopImmediatePropagation = vi.fn();
  guard.onPop({ isTrusted, stopImmediatePropagation });
  if (!stopImmediatePropagation.mock.calls.length) shown = pathname();
};
const jump = (by: number): void => {
  if (!entries[at + by]) return;
  at += by;
  pop();
};
const later: (() => void)[] = [];
const settle = (): void => {
  while (later.length) later.shift()?.();
};
const history = {
  get state(): unknown {
    return entries[at]?.state ?? null;
  },
  go: (by = 0): void => void later.push(() => jump(by)),
  replaceState: (state: unknown): void => {
    entries[at] = { path: pathname(), state };
  },
};
const goTo = (path: string): void =>
  guard.go(path, () => {
    entries = [...entries.slice(0, at + 1), { path, state: null }];
    at += 1;
    shown = path;
  });
const now = (): unknown[] => [shown, pathname(), leaveGuard.asking.value !== null];

beforeEach(() => {
  [entries, at, shown, isDirty] = [[{ path: "/sell", state: null }], 0, "/sell", false];
  guard = guardHistory({ history, pathname });
  takeBack = leaveGuard.declare(() => isDirty);
  goTo("/roles");
  goTo("/admin");
});
afterEach(() => {
  takeBack();
  leaveGuard.stay();
});

it("RF-GE-13: with nothing to lose, the app and the browser go freely", () => {
  jump(-1);
  expect(now()).toEqual(["/roles", "/roles", false]);
  jump(1);
  expect(now()).toEqual(["/admin", "/admin", false]);
});

it("RF-GE-13: another screen waits for the answer", () => {
  isDirty = true;
  goTo("/audit");
  expect(now()).toEqual(["/admin", "/admin", true]);
  leaveGuard.stay();
  expect(now()).toEqual(["/admin", "/admin", false]);
  goTo("/audit");
  leaveGuard.discard();
  expect(now()).toEqual(["/audit", "/audit", false]);
});

it("RF-GE-13: another address of the same screen asks nothing", () => {
  isDirty = true;
  goTo("/admin");
  jump(-1);
  expect(now()).toEqual(["/admin", "/admin", false]);
});

it.each([-1, -2])(
  "RF-GE-13: the browser's back, %i, keeps the screen and its address, and goes there after «Descartar»",
  (by) => {
    isDirty = true;
    const before = pathname();
    jump(by);
    const asked = pathname();
    settle();
    expect(now()).toEqual([before, before, true]);
    // Again while it asks: one question still.
    jump(by);
    settle();
    expect(now()).toEqual([before, before, true]);
    leaveGuard.discard();
    settle();
    expect(now()).toEqual([asked, asked, false]);
  },
);

it("RF-GE-13: forward asks too, and after «Volver» back works as before", () => {
  jump(-1);
  isDirty = true;
  jump(1);
  settle();
  expect(now()).toEqual(["/roles", "/roles", true]);
  leaveGuard.stay();
  isDirty = false;
  jump(-1);
  expect(now()).toEqual(["/sell", "/sell", false]);
});

it("RF-GE-13: an entry without its place is taken as the one before", () => {
  entries[1] = { path: "/roles", state: null };
  isDirty = true;
  jump(-1);
  settle();
  expect(now()).toEqual(["/admin", "/admin", true]);
});

it("RF-US-07: the address the app itself replaces (who comes in opens at their first screen) is never asked", () => {
  isDirty = true;
  entries[at] = { path: "/expenses", state: null };
  pop(false);
  expect(now()).toEqual(["/expenses", "/expenses", false]);
  isDirty = false;
  jump(-1);
  expect(now()).toEqual(["/roles", "/roles", false]);
});

it("RF-GE-13: a page loaded again goes on from its place", () => {
  guard = guardHistory({ history, pathname });
  isDirty = true;
  jump(-1);
  settle();
  expect(now()).toEqual(["/admin", "/admin", true]);
});
