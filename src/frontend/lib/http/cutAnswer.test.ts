// A page or an error cut halfway: what each says.
import { afterEach, expect, it, vi } from "vitest";
import { http } from "./http";
import { reachOf } from "./reachOf";

afterEach(() => vi.unstubAllGlobals());
const cut = (status: number) => async (): Promise<Response> =>
  new Response(new ReadableStream({ start: (c) => c.error(new TypeError("network error")) }), { status });

it.each([
  [200, "unknown"],
  [409, "refused"],
  [500, "failed"],
  [502, "unknown"],
  [401, "failed"],
] as const)("ADR-0028 §6: a %s cut: %s", async (status, reach) => {
  vi.stubGlobal("fetch", cut(status));
  vi.stubGlobal("navigator", { onLine: true });
  expect(reachOf(await http.post("/api/x/y", {}).catch((error: unknown) => error))).toBe(reach);
});
