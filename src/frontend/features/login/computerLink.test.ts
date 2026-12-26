// The link in the computer's QR (RF-US-02, ADR-0031 §4): the code goes after the «#», which no server nor proxy ever
// gets; it leaves the address at once; only a link of this same site is one; and a page nobody sees yet (prerendered, a
// tab behind) does nothing with it. Hostile links included.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computerLink } from "./computerLink";
import { usePhoneSignIn } from "./components/usePhoneSignIn";
import { fakePage, testHook } from "./testSignIn";

const CODE = "AbCdEfGhIjKlMnOpQrSt-_";
const HOME = "https://ferrebress.ejemplo.com/";
const page = Object.assign(new EventTarget(), { visibilityState: "visible" });
const win = new EventTarget();
const replaceState = vi.fn();

const openAt = (address: string): void => void vi.stubGlobal("location", new URL(address));

beforeEach(() => {
  vi.useFakeTimers();
  fakePage();
  page.visibilityState = "visible";
  vi.stubGlobal("document", page);
  vi.stubGlobal("addEventListener", win.addEventListener.bind(win));
  vi.stubGlobal("removeEventListener", win.removeEventListener.bind(win));
  vi.stubGlobal("history", { state: null, replaceState });
  openAt(`${HOME}?google=x#qr=${CODE}`);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("the link", () => {
  it("RF-US-02, ADR-0031 §4: the code only goes after the «#», never in what is sent to the server", () => {
    const link = new URL(computerLink.of(CODE));
    expect([link.origin + link.pathname, link.search, link.hash]).toEqual([HOME, "", `#qr=${CODE}`]);
    expect(computerLink.read(link.href)).toBe(CODE);
  });

  it.each([
    `https://otro-sitio.ejemplo.com/#qr=${CODE}`,
    `https://ferrebress.ejemplo.com.otro-sitio.ejemplo.com/#qr=${CODE}`,
    `http://ferrebress.ejemplo.com/#qr=${CODE}`,
    `${HOME}admin#qr=${CODE}`,
    `${HOME}#qr=${CODE}x`,
    `${HOME}#otro=${CODE}`,
    CODE,
    "7791234567890",
  ])("ADR-0031 §4: %s is no code of this site", (text) => {
    expect(computerLink.read(text)).toBeNull();
  });

  it("ADR-0031 §4: it leaves the address at once, also when it is no code; other addresses stay", () => {
    expect(computerLink.take()).toBe(CODE);
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/?google=x");
    openAt(`${HOME}#qr=otra-cosa`);
    expect(computerLink.take()).toBeNull();
    expect(replaceState).toHaveBeenCalledTimes(2);
    openAt(`${HOME}#abajo`);
    expect(computerLink.take()).toBeNull();
    expect(replaceState).toHaveBeenCalledTimes(2);
  });
});

describe("opening it on the phone", () => {
  const shown = async (): Promise<ReturnType<typeof testHook<ReturnType<typeof usePhoneSignIn>>>> => {
    const hook = testHook(usePhoneSignIn);
    await vi.advanceTimersByTimeAsync(100);
    return hook;
  };

  it("RF-US-02: Ingreso goes on with that computer", async () => {
    const hook = await shown();
    expect(hook.latest()).toMatchObject({ sheet: "scan", code: CODE });
    hook.latest().closeSheet();
    hook.unmount();
  });

  it("RF-US-02: with Ferrebress already open on that page, too", async () => {
    openAt(HOME);
    const hook = await shown();
    expect(hook.latest().sheet).toBeNull();
    openAt(`${HOME}#qr=${CODE}`);
    win.dispatchEvent(new Event("hashchange"));
    await vi.advanceTimersByTimeAsync(100);
    expect(hook.latest()).toMatchObject({ sheet: "scan", code: CODE });
    hook.latest().closeSheet();
    hook.unmount();
  });

  it("RF-US-02: drawn again while it goes on (the app heard who is in), it goes on; once closed, no more", async () => {
    (await shown()).unmount();
    // The address no longer has it.
    openAt(HOME);
    const again = await shown();
    expect(again.latest()).toMatchObject({ sheet: "scan", code: CODE });
    again.latest().closeSheet();
    again.unmount();
    const later = await shown();
    expect(later.latest().sheet).toBeNull();
    later.unmount();
  });

  it("ADR-0031 §4: prerendered or in a tab behind it does nothing until the person sees it, once", async () => {
    page.visibilityState = "hidden";
    const hook = await shown();
    expect([hook.latest().sheet, replaceState.mock.calls.length]).toEqual([null, 1]);
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(100);
    expect(hook.latest().sheet).toBeNull();
    page.visibilityState = "visible";
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(100);
    expect(hook.latest().sheet).toBe("scan");
    hook.latest().closeSheet();
    await vi.advanceTimersByTimeAsync(100);
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(100);
    expect(hook.latest().sheet).toBeNull();
    hook.unmount();
  });

  it("ADR-0031 §4: closed before anyone saw it, it never does anything", async () => {
    page.visibilityState = "hidden";
    const hook = await shown();
    hook.unmount();
    await vi.advanceTimersByTimeAsync(100);
    page.visibilityState = "visible";
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(100);
    expect(hook.latest().sheet).toBeNull();
    hook.latest().closeSheet();
  });
});
