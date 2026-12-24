// ADR-0009: «Más» of the computer's menu is open on one of its sections, or as it was left in this tab.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { memoryStorage } from "../storage/memoryStorage";
import { sessionValue } from "../storage/sessionValue";
import { useMoreOpen } from "./useMoreOpen";

beforeEach(() => vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage)));

const mount = (hasActive: boolean): { isOpen: () => boolean; toggle: () => void } => {
  let last: ReturnType<typeof useMoreOpen> = [false, () => undefined];
  const Probe = (): null => {
    last = useMoreOpen(hasActive);
    return null;
  };
  act(() => render(h(Probe, null), {} as Element));
  return { isOpen: () => last[0], toggle: () => void act(() => last[1]()) };
};

describe("useMoreOpen", () => {
  it("ADR-0009: closed at first; open when the screen is one of its sections", () => {
    expect(mount(false).isOpen()).toBe(false);
    expect(mount(true).isOpen()).toBe(true);
  });

  it("ADR-0009: left open, it is open again in this tab; closed, it stays closed (frame-more)", () => {
    const more = mount(false);
    more.toggle();
    expect([more.isOpen(), sessionValue.read("frame-more"), mount(false).isOpen()]).toEqual([
      true,
      "1",
      true,
    ]);
    more.toggle();
    expect([more.isOpen(), sessionValue.read("frame-more"), mount(false).isOpen()]).toEqual([
      false,
      "0",
      false,
    ]);
  });
});
