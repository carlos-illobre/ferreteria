// docs/ux/lineamientos.md: nothing shows for a quick wait; after 300 ms, the spinner.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAfterDelay } from "./useAfterDelay";

const mount = (delay?: number): { seen: boolean[]; show: (isOn: boolean) => void; leave: () => void } => {
  const parent = {} as Element;
  const seen: boolean[] = [];
  const Probe = ({ isOn }: { isOn: boolean }): null => {
    seen.push(useAfterDelay(isOn, delay));
    return null;
  };
  return {
    seen,
    show: (isOn) => act(() => render(h(Probe, { isOn }), parent)),
    leave: () => act(() => render(null, parent)),
  };
};
const wait = (ms: number): Promise<void> =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useAfterDelay", () => {
  it("lineamientos: nothing before 300 ms; from then on it shows, until the wait ends", () => {
    const { seen, show, leave } = mount();
    show(true);
    wait(299);
    expect(seen.at(-1)).toBe(false);
    wait(1);
    expect(seen.at(-1)).toBe(true);
    show(false);
    expect(seen.at(-1)).toBe(false);
    leave();
  });

  it("lineamientos: a wait shorter than the delay never shows anything", () => {
    const { seen, show, leave } = mount();
    show(true);
    wait(200);
    show(false);
    wait(1000);
    expect(seen.every((isLate) => !isLate)).toBe(true);
    leave();
  });

  it("lineamientos: a piece may wait longer than 300 ms", () => {
    const { seen, show, leave } = mount(800);
    show(true);
    wait(799);
    expect(seen.at(-1)).toBe(false);
    wait(1);
    expect(seen.at(-1)).toBe(true);
    leave();
  });
});
