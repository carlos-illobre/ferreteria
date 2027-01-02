// End-to-end tests (RF-VE-21): a dictation that hears what the test says, in place of Chrome's, which needs a microphone and Google. It
// keeps whether the microphone is open, as Chrome would.
import type { BrowserContext, Page } from "@playwright/test";

interface PageDictation {
  isOpen: boolean;
  // How many times it was asked to listen.
  asked: number;
  // The next time, instead of listening.
  error: string | null;
  hears: (ways: string[]) => void;
  ends: (error?: string) => void;
}
declare global {
  var e2eDictation: PageDictation;
}

const inPage = (): void => {
  type Handler = ((event: object) => void) | null;
  let now: FakeRecognition | null = null;
  const remember = (one: FakeRecognition): void => void (now = one);
  class FakeRecognition {
    [on: `on${string}`]: Handler;
    start(): void {
      remember(this);
      e2eDictation.asked += 1;
      const { error } = e2eDictation;
      e2eDictation.error = null;
      queueMicrotask(() => {
        if (error) return this.end(error);
        e2eDictation.isOpen = true;
        this.onstart?.({});
      });
    }
    end(error?: string): void {
      e2eDictation.isOpen = false;
      if (error) this.onerror?.({ error });
      this.onend?.({});
    }
    stop(): void {
      queueMicrotask(() => this.end());
    }
    abort(): void {
      e2eDictation.isOpen = false;
    }
  }
  globalThis.e2eDictation = {
    isOpen: false,
    asked: 0,
    error: null,
    hears: (ways) => now?.onresult?.({ results: [ways.map((transcript) => ({ transcript }))] }),
    ends: (error) => now?.end(error),
  };
  Object.assign(globalThis, { webkitSpeechRecognition: FakeRecognition });
};

export const dictation = {
  // Before the page opens.
  install: (on: BrowserContext | Page): Promise<unknown> => on.addInitScript(inPage),
  // The ways it may have been said, the likeliest first.
  hears: (page: Page, ...ways: string[]): Promise<void> =>
    page.evaluate((said) => e2eDictation.hears(said), ways),
  // Whoever spoke is silent; or it fails.
  ends: (page: Page, error?: string): Promise<void> => page.evaluate((why) => e2eDictation.ends(why), error),
  // The next time it is asked to listen.
  fails: (page: Page, error: string): Promise<void> =>
    page.evaluate((why) => void (e2eDictation.error = why), error),
  isOpen: (page: Page): Promise<boolean> => page.evaluate(() => e2eDictation.isOpen),
  asked: (page: Page): Promise<number> => page.evaluate(() => e2eDictation.asked),
};
