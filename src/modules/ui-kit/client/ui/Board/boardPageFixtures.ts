// Tests only (ADR-0046, ADR-0055 §3): the made-up page around the board's elements in Node: the document, the
// globals the board reads, pointer events that go down and up the tree, and a hook mounted as a screen would.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { vi } from "vitest";
import { FakeRect } from "./boardBoxFixtures";
import { FakeElement, type Listener } from "./boardElementFixtures";

// What the board's code and the test both handle.
export type PageElement = FakeElement & HTMLElement;

export const el = (tag: string, attrs: Record<string, string> = {}, ...kids: FakeElement[]): PageElement => {
  const made = new FakeElement(tag);
  Object.entries(attrs).forEach(([name, value]) => made.setAttribute(name, value));
  return made.append(...kids) as PageElement;
};

export const boxed = (made: PageElement, box: [number, number, number, number]): PageElement => {
  made.box = new FakeRect(...box);
  return made;
};

// A board: per column a section[data-col] (data-shown when on screen) with its count and its list of cards.
export const board = (columns: Record<string, string[]>, shown = Object.keys(columns)): PageElement =>
  el(
    "div",
    {},
    ...Object.entries(columns).map(([col, ids]) =>
      el(
        "section",
        shown.includes(col) ? { "data-col": col, "data-shown": "" } : { "data-col": col },
        el("span", { "data-count": "" }),
        el("div", { "data-list": col }, ...ids.map((id) => el("article", { "data-card": id }))),
      ),
    ),
  );

export const find = (root: PageElement, selector: string): PageElement =>
  root.querySelector(selector) as PageElement;

// A box where the board's code takes a DOMRect.
export const rect = (...box: number[]): DOMRect => new FakeRect(...box) as unknown as DOMRect;

export interface Page {
  document: PageElement;
  html: PageElement;
  body: PageElement;
  removeAllRanges: () => void;
}

// A fresh page; the tests' afterEach undoes it with vi.unstubAllGlobals().
export const fakePage = (): Page => {
  const body = el("body");
  const html = el("html", {}, body);
  const doc = el("#document", {}, html);
  Object.assign(doc, { documentElement: html, body, createElement: (tag: string) => el(tag) });
  const removeAllRanges = vi.fn();
  vi.stubGlobal("document", doc);
  vi.stubGlobal("CSS", { escape: (text: string) => text });
  vi.stubGlobal("DOMRect", FakeRect);
  vi.stubGlobal("HTMLElement", FakeElement);
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: (name: string) => ` ${name}-color ` }));
  vi.stubGlobal("getSelection", () => ({ removeAllRanges }));
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("requestAnimationFrame", (then: () => void) => setTimeout(then, 16));
  return { document: doc, html, body, removeAllRanges };
};

// The user turned the animations off (ADR-0014).
export const motionOff = (page: Page): void => page.html.setAttribute("data-motion", "off");

const listenersOf = (at: FakeElement, type: string, capture: boolean): Listener[] =>
  at.listeners.filter((l) => l.type === type && l.capture === capture);

// An event at `target`: first the capturing listeners from the top, then the others from the target up.
export const fire = (
  target: FakeElement,
  type: string,
  props: object = {},
): { defaultPrevented: boolean } => {
  const path: FakeElement[] = [];
  for (let at: FakeElement | null = target; at; at = at.parentElement) path.push(at);
  let isStopped = false;
  const e = { target, button: 0, clientX: 0, clientY: 0, pointerId: 1, defaultPrevented: false, ...props };
  Object.assign(e, {
    stopPropagation: () => (isStopped = true),
    preventDefault: () => (e.defaultPrevented = true),
  });
  const steps = [
    ...[...path].reverse().map((at) => [at, true] as const),
    ...path.map((at) => [at, false] as const),
  ];
  steps.forEach(([at, capture]) => {
    if (!isStopped) listenersOf(at, type, capture).forEach((l) => (l.fn as (e: object) => void)(e));
  });
  return e;
};

export interface Mounted<P, T> {
  value: () => T;
  update: (props: P) => void;
  unmount: () => void;
}

// A hook inside a component that draws nothing; act() runs its effects at once.
export const mountHook = <P extends object, T>(hook: (props: P) => T, props: P): Mounted<P, T> => {
  const out: T[] = [];
  const Probe = (p: P): null => {
    out.push(hook(p));
    return null;
  };
  const box = {} as Element;
  const draw = (p: P | null): void => {
    void act(() => render(p && h(Probe, p), box));
  };
  draw(props);
  return { value: () => out[out.length - 1] as T, update: draw, unmount: () => draw(null) };
};
