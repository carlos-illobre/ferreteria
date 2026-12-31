// RF-CF-28: the side menu starts minimized with large text, unless the window is wide; the ordinary one stays as it was.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { memoryStorage } from "../storage/memoryStorage";

type Media = EventTarget & { matches: boolean };

const open = async ({ isWide = false, isNarrow = false, kept = {} as Record<string, string> } = {}) => {
  vi.resetModules();
  const storage = memoryStorage({ length: 0 } as Storage);
  Object.entries(kept).forEach(([key, value]) => storage.setItem(`/|${key}`, value));
  vi.stubGlobal("sessionStorage", storage);
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
  vi.stubGlobal("document", { documentElement: { dataset: {} } });
  const wide = Object.assign(new EventTarget(), { matches: isWide }) as Media;
  const narrow = Object.assign(new EventTarget(), { matches: isNarrow }) as Media;
  const other = Object.assign(new EventTarget(), { matches: false }) as Media;
  const medias = Object.entries({ "1600px": wide, "1200px": narrow });
  const mediaOf = (asked: string): Media => medias.find(([width]) => asked.includes(width))?.[1] ?? other;
  vi.stubGlobal("window", { matchMedia: mediaOf });
  const { theme } = await import("../theme/theme");
  const { useMenuFold } = await import("./useMenuFold");
  let last: ReturnType<typeof useMenuFold> = [false, () => undefined];
  const Probe = (): null => {
    last = useMenuFold();
    return null;
  };
  const draw = (): void => void act(() => render(h(Probe, null), {} as Element));
  const isMinimized = (): boolean => {
    draw();
    return last[0];
  };
  const press = (): void => {
    draw();
    last[1]();
  };
  const widen = (): void => {
    wide.matches = true;
    wide.dispatchEvent(new Event("change"));
  };
  return { theme, isMinimized, press, widen, read: (key: string) => storage.getItem(`/|${key}`) };
};

afterEach(() => vi.unstubAllGlobals());

describe("useMenuFold", () => {
  it("ADR-0009: with the ordinary text it is open until its button; kept for the tab", async () => {
    const menu = await open();
    expect(menu.isMinimized()).toBe(false);
    menu.press();
    expect([menu.isMinimized(), menu.read("frame-collapsed")]).toEqual([true, "1"]);
    menu.press();
    expect([menu.isMinimized(), menu.read("frame-collapsed")]).toEqual([false, "0"]);
    expect((await open({ kept: { "frame-collapsed": "1" } })).isMinimized()).toBe(true);
  });

  it("ADR-0009: in a narrow window (the browser's zoom) it starts minimized, and its button opens it", async () => {
    const menu = await open({ isNarrow: true });
    expect(menu.isMinimized()).toBe(true);
    menu.press();
    expect([menu.isMinimized(), menu.read("frame-collapsed")]).toEqual([false, "0"]);
  });

  it("RF-CF-28: large text minimizes it, and turned off the ordinary one is as it was left", async () => {
    const menu = await open();
    menu.theme.setLargeText(true);
    expect(menu.isMinimized()).toBe(true);
    menu.press();
    expect([menu.isMinimized(), menu.read("frame-collapsed"), menu.read("frame-collapsed-large")]).toEqual([
      ...[false, null, "0"],
    ]);
    menu.press();
    menu.theme.setLargeText(false);
    expect(menu.isMinimized()).toBe(false);
  });

  it("RF-CF-28: a wide window has room for it open, also when it becomes wide", async () => {
    const menu = await open({ isWide: true });
    menu.theme.setLargeText(true);
    expect(menu.isMinimized()).toBe(false);
    const narrow = await open();
    narrow.theme.setLargeText(true);
    narrow.widen();
    expect(narrow.isMinimized()).toBe(false);
  });
});
