// ADR-0007, RF-CF-01: mode, palette and motion as attributes on <html>, remembered on the device under the build's
// prefix (RF-US-14); the mode follows the device until the person picks one with the sun and moon.
import { afterEach, describe, expect, it, vi } from "vitest";
import { memoryStorage } from "../storage/memoryStorage";

type Device = EventTarget & { matches: boolean };

// A page in Node: <html>'s attributes, the device's dark mode, its storage and the fades asked for.
const openPage = async (stored: Record<string, string> = {}, isDark = false) => {
  vi.resetModules();
  const storage = memoryStorage({ length: 0 } as Storage);
  Object.entries(stored).forEach(([key, value]) => storage.setItem(`/|${key}`, value));
  const dataset: DOMStringMap = {};
  const fades = vi.fn((update: () => void) => {
    update();
    return { ready: Promise.resolve(), finished: Promise.resolve() };
  });
  const device = Object.assign(new EventTarget(), { matches: isDark }) as Device;
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("document", { documentElement: { dataset }, startViewTransition: fades });
  vi.stubGlobal("window", {
    matchMedia: (query: string) => (query.includes("color-scheme") ? device : { matches: false }),
  });
  const { theme } = await import("./theme");
  return { theme, dataset, fades, device, saved: (key: string) => storage.getItem(`/|${key}`) };
};

// Each fade ends a moment later; the next change waits for it (fade.ts).
const fadeEnds = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

const turnDevice = (device: Device, isDark: boolean): void => {
  device.matches = isDark;
  device.dispatchEvent(new Event("change"));
};

afterEach(() => vi.unstubAllGlobals());

describe("theme at start", () => {
  it("ADR-0007: with nothing chosen it follows the device, in Lavanda, with motion", async () => {
    const { theme, dataset } = await openPage({}, true);
    expect([theme.mode.value, theme.chosenMode.value, theme.palette.value, theme.isMotionOn.value]).toEqual([
      "dark",
      null,
      "lavender",
      true,
    ]);
    expect(dataset).toEqual({ theme: "dark" });
  });

  it("RF-CF-01: it shows what the device remembers", async () => {
    const { theme, dataset } = await openPage(
      { "ui-mode": "light", "ui-palette": "clay", "ui-motion": "off" },
      true,
    );
    expect([theme.chosenMode.value, theme.palette.value, theme.isMotionOn.value]).toEqual([
      "light",
      "clay",
      false,
    ]);
    expect(dataset).toEqual({ theme: "light", palette: "clay", motion: "off" });
  });

  it("ADR-0007: an unknown remembered mode or palette is left aside", async () => {
    const { theme, dataset } = await openPage({ "ui-mode": "sepia", "ui-palette": "gold" });
    expect([theme.chosenMode.value, theme.palette.value]).toEqual([null, "lavender"]);
    expect(dataset).toEqual({ theme: "light" });
  });
});

describe("theme mode", () => {
  it("ADR-0007: until the person picks one, the mode follows the device as it changes, in a fade", async () => {
    const { theme, dataset, fades, device } = await openPage();
    turnDevice(device, true);
    expect([theme.mode.value, dataset["theme"], fades.mock.calls.length]).toEqual(["dark", "dark", 1]);
  });

  it("ADR-0007: the sun and moon pick the other mode, remembered, and the device no longer leads", async () => {
    const { theme, dataset, device, saved } = await openPage({}, true);
    theme.toggleMode();
    await fadeEnds();
    turnDevice(device, false);
    turnDevice(device, true);
    await fadeEnds();
    expect([theme.mode.value, theme.chosenMode.value, dataset["theme"], saved("ui-mode")]).toEqual([
      "light",
      "light",
      "light",
      "light",
    ]);
    theme.toggleMode();
    expect([theme.mode.value, saved("ui-mode"), dataset["theme"]]).toEqual(["dark", "dark", "dark"]);
  });
});

describe("theme palette and motion", () => {
  it("RF-CF-01: a new palette is remembered and painted in a fade; Lavanda removes the attribute", async () => {
    const { theme, dataset, fades, saved } = await openPage();
    theme.setPalette("forest");
    expect([theme.palette.value, dataset["palette"], saved("ui-palette")]).toEqual([
      "forest",
      "forest",
      "forest",
    ]);
    await fadeEnds();
    theme.setPalette("lavender");
    expect(["palette" in dataset, saved("ui-palette"), fades.mock.calls.length]).toEqual([
      false,
      "lavender",
      2,
    ]);
  });

  it("ADR-0007: the palette already shown changes nothing", async () => {
    const { theme, fades, saved } = await openPage();
    theme.setPalette("lavender");
    expect([fades.mock.calls.length, saved("ui-palette")]).toEqual([0, null]);
  });

  it("ADR-0014, RF-CF-01: motion turns off and on, remembered", async () => {
    const { theme, dataset, saved } = await openPage();
    theme.setMotion(false);
    expect([theme.isMotionOn.value, dataset["motion"], saved("ui-motion")]).toEqual([false, "off", "off"]);
    theme.setMotion(true);
    expect([theme.isMotionOn.value, "motion" in dataset, saved("ui-motion")]).toEqual([true, false, "on"]);
  });
});

describe("theme large text", () => {
  it("RF-CF-28: off at first; on and off again at once, remembered, and nothing left on the page", async () => {
    const { theme, dataset, saved } = await openPage();
    expect([theme.isLargeText.value, "text" in dataset]).toEqual([false, false]);
    theme.setLargeText(true);
    expect([theme.isLargeText.value, dataset["text"], saved("ui-text")]).toEqual([true, "large", "large"]);
    theme.setLargeText(false);
    expect([theme.isLargeText.value, "text" in dataset, saved("ui-text")]).toEqual([false, false, "normal"]);
  });

  it("RF-CF-28: what the device remembers is there from the start", async () => {
    expect((await openPage({ "ui-text": "large" })).dataset["text"]).toBe("large");
  });

  it("RF-CF-28: it comes with the rest of the account's choices", async () => {
    const { theme, dataset } = await openPage();
    theme.apply({ mode: null, palette: "lavender", isMotionOn: true, isLargeText: true });
    expect([dataset["text"], theme.isLargeText.value]).toEqual(["large", true]);
  });
});

describe("theme.apply", () => {
  it("RF-CF-01: a choice made on another device: mode and palette in one fade, all three remembered", async () => {
    const { theme, dataset, fades, saved } = await openPage();
    theme.apply({ mode: "dark", palette: "steel", isMotionOn: false, isLargeText: false });
    expect(dataset).toEqual({ theme: "dark", palette: "steel", motion: "off" });
    expect([fades.mock.calls.length, saved("ui-mode"), saved("ui-palette"), saved("ui-motion")]).toEqual([
      1,
      "dark",
      "steel",
      "off",
    ]);
  });

  it("ADR-0007: following the device again forgets the chosen mode; nothing new, no fade", async () => {
    const { theme, fades, saved } = await openPage({ "ui-mode": "light" });
    theme.apply({ mode: null, palette: "lavender", isMotionOn: true, isLargeText: false });
    expect([theme.chosenMode.value, saved("ui-mode"), fades.mock.calls.length]).toEqual([null, null, 0]);
  });

  it("ADR-0007: a new palette alone also fades", async () => {
    const { theme, fades } = await openPage();
    theme.apply({ mode: null, palette: "clay", isMotionOn: true, isLargeText: false });
    expect([theme.palette.value, fades.mock.calls.length]).toEqual(["clay", 1]);
  });
});
