// The computer's Ingreso (lineamientos «Ingreso en la computadora» [SI]): the 1536 × 1024 canvas fits the window in
// height and stretches in width; its curves close.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testHook } from "../testSignIn";
import { loginCurves } from "./loginCurves";
import { useCanvasScale } from "./useCanvasScale";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the canvas", () => {
  it("lineamientos [SI]: scaled to the window's height, the spare width shared out; again on resize", async () => {
    const listeners = new Map<string, () => void>();
    vi.stubGlobal("innerWidth", 1920);
    vi.stubGlobal("innerHeight", 512);
    vi.stubGlobal("addEventListener", (name: string, listener: () => void) => listeners.set(name, listener));
    vi.stubGlobal("removeEventListener", (name: string) => listeners.delete(name));
    const style = new Map<string, string>();
    const hook = testHook(useCanvasScale);
    hook.latest().current = {
      style: { setProperty: (name: string, value: string) => style.set(name, value) },
    } as never;
    await vi.advanceTimersByTimeAsync(100);
    expect(Object.fromEntries(style)).toEqual({ "--k": "0.5", "--x": "2304px" });
    vi.stubGlobal("innerWidth", 1024);
    hook.latest().current = null;
    listeners.get("resize")?.();
    hook.unmount();
    await vi.advanceTimersByTimeAsync(100);
    expect(listeners.size).toBe(0);
  });

  it("lineamientos [SI]: every curve of the scene is a closed path", () => {
    for (const curve of Object.values(loginCurves)) expect(curve).toMatch(/^M.* Z$/);
  });
});
