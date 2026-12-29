// S5 UI-7, RF-AN-07: what the page tells the server by itself never shows, keeps nor repeats anything, whatever comes back.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { httpSettings } from "./httpSettings";
import { tell } from "./tell";

const seen = { oldVersion: vi.fn(), signIn: vi.fn(), confirm: vi.fn(), removed: vi.fn() };

beforeEach(() => {
  Object.assign(httpSettings, {
    ...{ apiVersion: 3, onOldVersion: seen.oldVersion, signInAgain: seen.signIn },
    ...{ confirmAgain: seen.confirm, onAccountRemoved: seen.removed },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("RF-AN-07: it goes once, with the version and a key of its own", async () => {
  const fetching = vi.fn((...sent: [path: string, init: RequestInit]) =>
    Promise.resolve(new Response(JSON.stringify(sent.length))),
  );
  vi.stubGlobal("fetch", fetching);
  expect(await tell("/api/anomalies/screenError", { name: "TypeError" })).toBe(true);
  expect(fetching).toHaveBeenCalledOnce();
  const [path, init] = fetching.mock.calls[0] ?? [];
  expect([path, init?.method, init?.body]).toEqual([
    "/api/anomalies/screenError",
    "POST",
    '{"name":"TypeError"}',
  ]);
  expect(init?.headers).toMatchObject({ "X-Api-Version": "3", "Idempotency-Key": expect.any(String) });
});

it.each([
  ["an old version (426)", 426, "version_outdated"],
  ["a confirmation asked for", 403, "confirm_needed"],
  ["an expired session", 401, "session_expired"],
  ["an account taken away", 401, "account_removed"],
  ["a server failure", 500, "server_failure"],
])("S5 UI-7: with %s nothing happens on the screen and it does not go again", async (_, status, code) => {
  const answer = new Response(JSON.stringify({ code }), { status });
  const fetching = vi.fn(async () => answer);
  vi.stubGlobal("fetch", fetching);
  await expect(tell("/api/x", {})).resolves.toBe(false);
  expect(fetching).toHaveBeenCalledOnce();
  // Read, so the browser lets the request go.
  expect(answer.bodyUsed).toBe(true);
  for (const reaction of Object.values(seen)) expect(reaction).not.toHaveBeenCalled();
});

it("S5 UI-7: without connection it is lost in silence", async () => {
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
  await expect(tell("/api/x", {})).resolves.toBe(false);
});
