// RF-TE-02, RF-TE-13 (ADR-0058 §4): an element that acts as a button answers to the keyboard like one.
import { describe, expect, it, vi } from "vitest";
import { asButton } from "./asButton";

const press = (key: string, more: { repeat?: boolean; isInside?: boolean } = {}) => {
  const onClick = vi.fn();
  const preventDefault = vi.fn();
  const currentTarget = {};
  const event = {
    key,
    repeat: more.repeat ?? false,
    currentTarget,
    target: more.isInside ? {} : currentTarget,
    preventDefault,
  } as unknown as KeyboardEvent;
  asButton(onClick).onKeyDown(event);
  return { clicks: onClick.mock.calls.length, stops: preventDefault.mock.calls.length };
};

describe("RF-TE-02: asButton", () => {
  it("is reached with Tab and says it is a button", () =>
    expect(asButton(() => undefined)).toMatchObject({ role: "button", tabIndex: 0 }));

  it.each(["Enter", " "])("«%s» presses it, and the page does not scroll", (key) =>
    expect(press(key)).toEqual({ clicks: 1, stops: 1 }),
  );

  it("held, it is pressed once", () =>
    expect(press("Enter", { repeat: true })).toEqual({ clicks: 0, stops: 1 }));

  it("another key, or one pressed on a control inside, is not its own", () => {
    expect(press("a")).toEqual({ clicks: 0, stops: 0 });
    expect(press("Enter", { isInside: true })).toEqual({ clicks: 0, stops: 0 });
  });
});
