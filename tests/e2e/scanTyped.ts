// RF-TE-14: a barcode reader that types, whatever the speed of the machine: the browser's own keys, with the time a reader
// leaves between them.
import type { Page } from "@playwright/test";

const betweenKeysMs = 4;

// Before the page's own code: while a code is typed, each key says it came a moment after the one before.
export const watchScans = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    const own = window as unknown as { scannedAt: number | null };
    own.scannedAt = null;
    const real = Object.getOwnPropertyDescriptor(Event.prototype, "timeStamp")?.get;
    Object.defineProperty(Event.prototype, "timeStamp", {
      configurable: true,
      get(this: Event) {
        return own.scannedAt ?? (real?.call(this) as number);
      },
    });
  });

export const scan = async (page: Page, code: string): Promise<void> => {
  const setTime = (gap: number | null): Promise<void> =>
    page.evaluate((by) => {
      const own = window as unknown as { scannedAt: number | null };
      own.scannedAt = by === null ? null : (own.scannedAt ?? new Event("now").timeStamp) + by;
    }, gap);
  for (const key of [...code, "Enter"]) {
    await setTime(betweenKeysMs);
    await page.keyboard.press(key);
  }
  await setTime(null);
};
