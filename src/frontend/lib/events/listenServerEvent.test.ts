// The client side of the event channel (ADR-0030 §1; RF-US-06): open only while a screen listens and the
// screen is visible, closed when hidden, each event to the listeners of its name.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listenServerEvent } from "./listenServerEvent";

class FakeEventSource {
  static opened: FakeEventSource[] = [];
  onmessage: ((message: MessageEvent<string>) => void) | null = null;
  isClosed = false;
  constructor(readonly url: string) {
    FakeEventSource.opened.push(this);
  }
  close(): void {
    this.isClosed = true;
  }
  receive(name: string, data: unknown): void {
    this.onmessage?.(new MessageEvent("message", { data: JSON.stringify({ name, data }) }));
  }
}

const page = new EventTarget() as EventTarget & { visibilityState: DocumentVisibilityState };
const show = (state: DocumentVisibilityState): void => {
  page.visibilityState = state;
  page.dispatchEvent(new Event("visibilitychange"));
};
const open = (): FakeEventSource[] => FakeEventSource.opened.filter((source) => !source.isClosed);

beforeEach(() => {
  FakeEventSource.opened = [];
  page.visibilityState = "visible";
  vi.stubGlobal("EventSource", FakeEventSource);
  vi.stubGlobal("document", page);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("listenServerEvent", () => {
  it("ADR-0030 §1: one channel for every listener, closed when the last one stops", () => {
    const stopScan = listenServerEvent("scan", () => undefined);
    const stopPresence = listenServerEvent("presence", () => undefined);
    expect(open().map((source) => source.url)).toEqual(["/api/events"]);
    stopScan();
    expect(open()).toHaveLength(1);
    stopPresence();
    expect(open()).toEqual([]);
  });

  it("ADR-0030 §1: hidden the channel closes; visible again it opens", () => {
    const stop = listenServerEvent("presence", () => undefined);
    show("hidden");
    expect(open()).toEqual([]);
    show("visible");
    expect(open()).toHaveLength(1);
    stop();
  });

  it("ADR-0030 §1: nothing opens while the screen is hidden", () => {
    show("hidden");
    const stop = listenServerEvent("presence", () => undefined);
    expect(FakeEventSource.opened).toEqual([]);
    stop();
  });

  it("RF-US-06: each event goes to the listeners of its name with its data", () => {
    const scans: unknown[] = [];
    const presences: unknown[] = [];
    const stopScan = listenServerEvent("scan", (data) => scans.push(data));
    const stopPresence = listenServerEvent("presence", (data) => presences.push(data));
    open()[0]?.receive("scan", { code: "7791234567890" });
    open()[0]?.receive("other", {});
    expect(scans).toEqual([{ code: "7791234567890" }]);
    expect(presences).toEqual([]);
    stopScan();
    stopPresence();
  });

  it("ADR-0030 §3: a state sent when the channel opened reaches a listener that joins after it", () => {
    const stopScan = listenServerEvent("scan", () => undefined);
    open()[0]?.receive("presence", { isPhoneConnected: true });
    open()[0]?.receive("scan", { code: "7791234567890" });
    const presences: unknown[] = [];
    const scans: unknown[] = [];
    const stopPresence = listenServerEvent("presence", (data) => presences.push(data), { isState: true });
    // An event is not a state: a code read before is not read again.
    const stopLateScan = listenServerEvent("scan", (data) => scans.push(data));
    expect(presences).toEqual([{ isPhoneConnected: true }]);
    expect(scans).toEqual([]);
    stopPresence();
    stopLateScan();
    stopScan();
  });

  it("ADR-0030 §3: a state from a channel that closed is not given: the next channel sends its own", () => {
    const stopScan = listenServerEvent("scan", () => undefined);
    open()[0]?.receive("presence", { isPhoneConnected: true });
    show("hidden");
    show("visible");
    const presences: unknown[] = [];
    const stopPresence = listenServerEvent("presence", (data) => presences.push(data), { isState: true });
    expect(presences).toEqual([]);
    stopPresence();
    stopScan();
  });
});
