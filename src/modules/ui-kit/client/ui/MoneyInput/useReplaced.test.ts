// RF-PR-05: a box whose value is replaced by what is typed, as a browser's address bar.
// @vitest-environment happy-dom
import { createRef, h, render } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useReplaced } from "./useReplaced";

const drawn = (isOn: boolean): { box: HTMLInputElement; selected: ReturnType<typeof vi.fn> } => {
  const field = createRef<HTMLInputElement>();
  const Box = () => {
    useReplaced(field, isOn);
    return h("input", { ref: field, value: "9.000" });
  };
  render(h(Box, null), document.body);
  const box = field.current as HTMLInputElement;
  const selected = vi.fn();
  box.select = selected;
  return { box, selected };
};
const press = (box: HTMLInputElement): boolean =>
  box.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));

afterEach(() => render(null, document.body));

describe("useReplaced", () => {
  it("RF-PR-05: the press that brings the cursor in selects it all; the second one is an ordinary click", () => {
    const { box, selected } = drawn(true);
    expect(press(box)).toBe(false);
    expect([document.activeElement, selected.mock.calls.length]).toEqual([box, 1]);
    expect(press(box)).toBe(true);
    expect(selected).toHaveBeenCalledTimes(1);
  });

  it("RF-PR-05: a box that does not ask for it stays ordinary", () => {
    const { box, selected } = drawn(false);
    expect(press(box)).toBe(true);
    box.focus();
    expect(selected).not.toHaveBeenCalled();
  });

  it("RF-PR-05: without a box there is nothing to listen to", () => {
    const Nothing = () => {
      useReplaced(createRef<HTMLInputElement>(), true);
      return null;
    };
    expect(() => render(h(Nothing, null), document.body)).not.toThrow();
  });
});
