// Tests only (ADR-0046): the browser's EventSource and the page's visibility, without a browser.
import { afterEach, beforeEach, vi } from "vitest";

export class FakeEventSource {
  static opened: FakeEventSource[] = [];
  onmessage: ((message: MessageEvent<string>) => void) | null = null;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  readonly CLOSED = 2;
  readyState = 1;
  isClosed = false;
  constructor(readonly url: string) {
    FakeEventSource.opened.push(this);
  }
  close(): void {
    this.isClosed = true;
  }
  open(): void {
    this.onopen?.();
  }
  // Refused by an answer of the server, for good; or cut, and the browser tries again.
  fail({ isForGood }: { isForGood: boolean }): void {
    this.readyState = isForGood ? this.CLOSED : 0;
    this.isClosed = isForGood;
    this.onerror?.();
  }
  receive(name: string, data: unknown): void {
    this.onmessage?.(new MessageEvent("message", { data: JSON.stringify({ name, data }) }));
  }
}

export const page = new EventTarget() as EventTarget & { visibilityState: DocumentVisibilityState };
export const show = (state: DocumentVisibilityState): void => {
  page.visibilityState = state;
  page.dispatchEvent(new Event("visibilitychange"));
};
export const open = (): FakeEventSource[] => FakeEventSource.opened.filter((source) => !source.isClosed);

// Each test file of the channel calls it once.
export const fakeEachTest = (): void => {
  beforeEach(() => {
    FakeEventSource.opened = [];
    page.visibilityState = "visible";
    vi.stubGlobal("EventSource", FakeEventSource);
    vi.stubGlobal("document", page);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
};
