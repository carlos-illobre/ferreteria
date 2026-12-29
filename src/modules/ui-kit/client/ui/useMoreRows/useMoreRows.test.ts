// RF-VE-14: a long list drawn a few rows at a time: when it asks for more, and that another list starts from its top.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { type MoreRows, useMoreRows } from "./useMoreRows";

let watched: unknown[];
let see: (isIntersecting: boolean) => void;

class FakeIntersectionObserver {
  constructor(onSeen: (entries: { isIntersecting: boolean }[]) => void) {
    see = (isIntersecting) => onSeen([{ isIntersecting: false }, { isIntersecting }]);
  }
  observe(row: unknown): void {
    watched.push(row);
  }
  disconnect(): void {
    watched = [];
  }
}

const box = { scrollTop: 0, parentElement: null };
const holder = { scrollTop: 0, parentElement: box, children: [] as number[] };
const rowsTo = (count: number): number[] => Array.from({ length: count }, (_, index) => index + 1);
const parent = {} as Element;
const onMore = vi.fn();

const draw = (more: Partial<MoreRows>, on: unknown = holder): void => {
  const Probe = (): null => {
    const ref = useMoreRows({ rows: holder.children, total: 100, listKey: "a", onMore, ...more });
    ref.current ??= on as HTMLElement;
    return null;
  };
  act(() => render(h(Probe, null), parent));
};

beforeEach(() => {
  watched = [];
  box.scrollTop = 0;
  holder.children = rowsTo(60);
  onMore.mockClear();
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
});
afterEach(() => {
  act(() => render(null, parent));
  vi.unstubAllGlobals();
});

it("watches a row well before the end, and the last one; seeing one asks for more", () => {
  draw({});
  expect(watched).toEqual([31, 60]);
  see(false);
  expect(onMore).not.toHaveBeenCalled();
  see(true);
  expect(onMore).toHaveBeenCalledOnce();
});

it("with all of them drawn, or none, nothing is watched", () => {
  draw({ total: 60 });
  expect(watched).toEqual([]);
  act(() => render(null, parent));
  draw({ total: 0 }, null);
  expect(watched).toEqual([]);
});

it("another list starts from the top; the same one with more rows stays where it is", () => {
  const Probe = ({ listKey, rows }: Pick<MoreRows, "listKey" | "rows">): null => {
    useMoreRows({ rows, total: 100, listKey, onMore }).current ??= holder as unknown as HTMLElement;
    return null;
  };
  const show = (listKey: string, count: number): void => {
    holder.children = rowsTo(count);
    act(() => render(h(Probe, { listKey, rows: holder.children }), parent));
  };
  show("a", 60);
  box.scrollTop = 500;
  show("a", 90);
  expect([box.scrollTop, watched]).toEqual([500, [61, 90]]);
  show("b", 60);
  expect(box.scrollTop).toBe(0);
  show("c", 60);
  expect(box.scrollTop).toBe(0);
});
