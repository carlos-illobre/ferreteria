// A window opens (ADR-0009: a dialog on the computer, a sheet on the phone): it plays its entrance one frame after it
// is drawn, the dialog puts the cursor in its first field (the sheet does not, so the keyboard does not cover it), and
// closing it gives the focus back to what had it.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEnter } from "./useEnter";
import { useSizeMorph } from "./useSizeMorph";

vi.mock("./useSizeMorph", () => ({ useSizeMorph: vi.fn() }));

const frames: (() => void)[] = [];
const opener = { focus: vi.fn() };
const field = { focus: vi.fn() };

const open = (
  isFocusing: boolean,
  box: unknown,
): { seen: boolean[]; ref: () => unknown; close: () => void } => {
  const parent = {} as Element;
  const seen: boolean[] = [];
  let ref: { current: unknown } = { current: null };
  const Layer = (): null => {
    const entered = useEnter<HTMLElement>(isFocusing);
    entered.ref.current = box as HTMLElement;
    ref = entered.ref;
    seen.push(entered.isIn);
    return null;
  };
  act(() => render(h(Layer, null), parent));
  return { seen, ref: () => ref, close: () => act(() => render(null, parent)) };
};

beforeEach(() => {
  frames.length = 0;
  vi.stubGlobal("document", { activeElement: opener });
  vi.stubGlobal("requestAnimationFrame", (frame: () => void) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.splice(id - 1, 1, () => undefined));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("useEnter", () => {
  it("ADR-0014: the entrance starts one frame after the window is drawn", () => {
    const { seen, close } = open(false, null);
    expect(seen).toEqual([false]);
    act(() => frames.forEach((frame) => frame()));
    expect(seen.at(-1)).toBe(true);
    close();
  });

  it("ADR-0009: the computer's dialog puts the cursor in its first field", () => {
    const querySelector = vi.fn(() => field);
    const { close } = open(true, { querySelector });
    expect(querySelector).toHaveBeenCalledWith("[autofocus], input, textarea");
    expect(field.focus).toHaveBeenCalledOnce();
    close();
  });

  it("ADR-0009: a dialog without fields, or not drawn, puts it nowhere", () => {
    const noField = open(true, { querySelector: () => null });
    noField.close();
    const notDrawn = open(true, null);
    notDrawn.close();
    expect(field.focus).not.toHaveBeenCalled();
  });

  it("ADR-0009: the phone's sheet does not raise the keyboard", () => {
    const querySelector = vi.fn(() => field);
    const { close } = open(false, { querySelector });
    expect(querySelector).not.toHaveBeenCalled();
    close();
  });

  it("ADR-0009: closed, the focus goes back to what had it, without scrolling, and the entrance never runs", () => {
    const { seen, close } = open(false, null);
    close();
    frames.forEach((frame) => frame());
    expect(opener.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    expect(seen).toEqual([false]);
  });

  it("ADR-0009: with nothing focused before, closing focuses nothing", () => {
    vi.stubGlobal("document", { activeElement: null });
    const { close } = open(false, null);
    expect(close).not.toThrow();
  });

  it("ADR-0014: its height eases to the content's", () => {
    const { ref, close } = open(false, null);
    expect(useSizeMorph).toHaveBeenCalledWith(ref());
    close();
  });
});
