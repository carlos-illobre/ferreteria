// The device's measures inside the requests (ADR-0024 §3–4, RNF-20): no request of their own, under 200 bytes.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "./http";
import { httpMetrics } from "./httpMetrics";

const fakeFetch = vi.fn<typeof fetch>();
const ok = (): void => void fakeFetch.mockResolvedValueOnce(Response.json({}));
// The X-Metrics header of each request sent so far.
const sentMetrics = (): (string | undefined)[] =>
  fakeFetch.mock.calls.map(([, init]) => (init?.headers as Record<string, string>)["X-Metrics"]);

beforeEach(() => {
  vi.stubGlobal("fetch", fakeFetch);
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-16T15:00:00.000Z") });
  httpMetrics.answered();
  while (httpMetrics.header(0) !== "");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  fakeFetch.mockReset();
});

describe("httpMetrics", () => {
  it("RNF-20 time.screenOpen, time.save: each answer's time goes inside the next request, never alone", async () => {
    ok();
    ok();
    ok();
    await http.get("/api/sell/sell");
    await http.post("/api/sell/charge", {});
    await http.get("/api/sell/sell");
    const [first, second, third] = sentMetrics();
    expect(first).toBeUndefined();
    expect(second).toMatch(/^time\.screenOpen=\d+$/);
    expect(third).toMatch(/^time\.save=\d+$/);
    expect(fakeFetch).toHaveBeenCalledTimes(3);
  });

  it("RNF-20 data.cellularPerMonth: every request says the connection type when the browser knows it", async () => {
    vi.stubGlobal("navigator", { connection: { type: "cellular" } });
    ok();
    await http.get("/api/sell/sell");
    expect(sentMetrics()).toEqual(["c=cellular"]);
  });

  it("RNF-20 uptime.window: from the first failure until a request gets an answer, which carries the outage", async () => {
    fakeFetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    fakeFetch.mockResolvedValueOnce(new Response("Bad Gateway", { status: 502 }));
    ok();
    ok();
    await http.get("/api/sell/sell").catch(() => undefined);
    vi.setSystemTime(new Date("2026-12-16T15:00:30.000Z"));
    await http.get("/api/sell/sell").catch(() => undefined);
    vi.setSystemTime(new Date("2026-12-16T15:02:00.000Z"));
    await http.get("/api/sell/sell");
    await http.get("/api/sell/sell");
    const [, during, back, after] = sentMetrics();
    expect(during).toBe("uptime.window=30000");
    expect(back).toBe("uptime.window=120000");
    expect(after).toMatch(/^time\.screenOpen=\d+$/);
  });

  it("ADR-0024 §4: the header stays under 200 bytes; the samples that do not fit wait for the next request", () => {
    for (let i = 0; i < 50; i += 1) httpMetrics.add("time.search", 1000 + i);
    const first = httpMetrics.header(0);
    const second = httpMetrics.header(0);
    expect(first.length).toBeLessThanOrEqual(200);
    expect(first.length).toBeGreaterThan(190);
    const values = [first, second].flatMap((header) => header.replace("time.search=", "").split(","));
    expect(values).toEqual(Array.from({ length: 50 }, (_, i) => String(1000 + i)));
  });
});
