// lineamientos «Ingreso en la computadora» [SI]: the sample phone's frame keeps its storage in memory, starting as a
// copy of the device's (its mode, palette and motion), and never writes the device's.
import { afterEach, describe, expect, it, vi } from "vitest";
import { keepStorageApart } from "./keepStorageApart";
import { memoryStorage } from "./memoryStorage";

// A device's storage with the page's mode, and two odd slots a browser can report: an empty one and a key gone.
const deviceStorage = (): Storage => {
  const device = memoryStorage({ length: 0 } as Storage);
  device.setItem("/|ui-mode", "dark");
  return {
    ...device,
    length: 3,
    key: (index: number) => ["/|ui-mode", null, "gone"][index] ?? null,
    getItem: (key: string) => device.getItem(key),
  } as Storage;
};

afterEach(() => vi.unstubAllGlobals());

describe("the frame's storage", () => {
  it("starts as a copy of the device's: the sample follows the page's mode", () => {
    const copy = memoryStorage(deviceStorage());
    const seen = [copy.length, copy.key(0), copy.key(2), copy.getItem("/|ui-mode"), copy.getItem("gone")];
    expect(seen).toEqual([2, "/|ui-mode", null, "dark", ""]);
  });

  it("keeps what it writes in memory, and forgets it", () => {
    const device = deviceStorage();
    const copy = memoryStorage(device);
    copy.setItem("/|ferrebress-sale", "{}");
    expect(device.getItem("/|ferrebress-sale")).toBeNull();
    copy.removeItem("/|ui-mode");
    expect(copy.getItem("/|ui-mode")).toBeNull();
    copy.clear();
    expect(copy.length).toBe(0);
  });

  it("takes the place of both storages of the page", () => {
    const page = {} as Window;
    vi.stubGlobal("window", page);
    vi.stubGlobal("localStorage", deviceStorage());
    vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage));
    keepStorageApart();
    page.localStorage.setItem("/|ui-mode", "light");
    expect([page.localStorage.getItem("/|ui-mode"), localStorage.getItem("/|ui-mode")]).toEqual([
      "light",
      "dark",
    ]);
    expect(page.sessionStorage.length).toBe(0);
  });
});
