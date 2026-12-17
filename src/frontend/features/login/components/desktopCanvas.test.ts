// The computer's Ingreso (lineamientos «Ingreso en la computadora» [SI]): the 1536 × 1024 canvas fits the window in
// height and stretches in width; its curves close; its sample code changes every 60 seconds and stops while read.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testHook } from "../testSignIn";
import { loginCurves } from "./loginCurves";
import { qrModules } from "./qrModules";
import { useCanvasScale } from "./useCanvasScale";
import { useQrCountdown } from "./useQrCountdown";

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

describe("the sample code", () => {
  it("lineamientos [OK]: starts at 0:44, renews at 0 with a fade and starts again at 1:00", async () => {
    const hook = testHook(() => useQrCountdown(false));
    await vi.advanceTimersByTimeAsync(100);
    expect(hook.latest()).toMatchObject({ left: 44, modules: qrModules.first, isRenewing: false });
    await vi.advanceTimersByTimeAsync(44_000);
    expect(hook.latest()).toMatchObject({ left: 60, share: 1, isRenewing: true });
    await vi.advanceTimersByTimeAsync(300);
    expect(hook.latest().isRenewing).toBe(false);
    expect(hook.latest().modules).not.toBe(qrModules.first);
    expect(hook.latest().modules).toMatch(/M22 22h5v5h-5z/);
    hook.unmount();
  });

  it("lineamientos [OK]: the countdown stops while the phone is reading the code", async () => {
    const hook = testHook(() => useQrCountdown(true));
    await vi.advanceTimersByTimeAsync(10_000);
    expect(hook.latest().left).toBe(44);
    hook.unmount();
  });
});
