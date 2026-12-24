// The cursor in a field when it shows up (CU-06 the search, CU-09 the sale's quantity), or once a sheet has slid in
// (ADR-0009, the phone), and never once the field is gone.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAutoFocus } from "./useAutoFocus";

const mount = (
  field: { focus: () => void } | null,
  delay?: number,
): { show: (isOn: boolean) => void; leave: () => void } => {
  const parent = {} as Element;
  const ref = { current: field as HTMLElement | null };
  const Probe = ({ isOn }: { isOn: boolean }): null => {
    useAutoFocus(ref, isOn, delay);
    return null;
  };
  return {
    show: (isOn) => act(() => render(h(Probe, { isOn }), parent)),
    leave: () => act(() => render(null, parent)),
  };
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useAutoFocus", () => {
  it("CU-06: the field gets the cursor as soon as it shows", () => {
    const focus = vi.fn();
    const { show, leave } = mount({ focus });
    show(true);
    expect(focus).toHaveBeenCalledOnce();
    leave();
  });

  it("CU-09: not while it is off; once it turns on, it does", () => {
    const focus = vi.fn();
    const { show, leave } = mount({ focus });
    show(false);
    expect(focus).not.toHaveBeenCalled();
    show(true);
    expect(focus).toHaveBeenCalledOnce();
    leave();
  });

  it("ADR-0009: in a sheet it waits for it to settle", () => {
    const focus = vi.fn();
    const { show, leave } = mount({ focus }, 320);
    show(true);
    act(() => {
      vi.advanceTimersByTime(319);
    });
    expect(focus).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(focus).toHaveBeenCalledOnce();
    leave();
  });

  it("ADR-0009: a sheet closed before it settled puts the cursor nowhere", () => {
    const focus = vi.fn();
    const { show, leave } = mount({ focus }, 320);
    show(true);
    leave();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(focus).not.toHaveBeenCalled();
  });

  it("CU-06: a field not drawn yet gets nothing, at once or after the wait", () => {
    const empty = mount(null);
    expect(() => empty.show(true)).not.toThrow();
    empty.leave();
    const later = mount(null, 100);
    later.show(true);
    expect(() =>
      act(() => {
        vi.advanceTimersByTime(100);
      }),
    ).not.toThrow();
    later.leave();
  });
});
