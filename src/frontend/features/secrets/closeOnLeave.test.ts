// ADR-0049 §3.1 RF-CF-16 (S3 PAN-5): the load window, with the key typed, never goes with the page when it leaves
// (to Google to confirm who acts) nor when it is hidden for good or kept in the browser's back-forward cache.
import { describe, expect, it, vi } from "vitest";
import { closeOnLeave } from "./closeOnLeave";

describe("closeOnLeave", () => {
  it("S3 PAN-5: before leaving the page and on pagehide the window closes; once the screen is gone, nothing", () => {
    const page = new EventTarget();
    const close = vi.fn();
    const stop = closeOnLeave(page, close);
    page.dispatchEvent(new Event("beforeunload"));
    page.dispatchEvent(new Event("pagehide"));
    expect(close).toHaveBeenCalledTimes(2);
    stop();
    page.dispatchEvent(new Event("beforeunload"));
    page.dispatchEvent(new Event("pagehide"));
    expect(close).toHaveBeenCalledTimes(2);
  });
});
