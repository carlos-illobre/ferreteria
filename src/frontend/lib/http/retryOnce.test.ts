// ADR-0028 §6: «Reintentar» never does it twice. The server here keeps the answers by key and by person, as the real one.
import { afterEach, describe, expect, it, vi } from "vitest";
import { sameKey } from "@modules/ui-kit/client/ui/Toast/sameKey";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { http } from "./http";
import { httpSettings } from "./httpSettings";
import { reachOf } from "./reachOf";

afterEach(() => {
  vi.unstubAllGlobals();
  httpSettings.whoActs = () => null;
});

type Try = "ok" | "lost" | "cutBody" | "proxy" | "other" | "failed";
const json = (status: number, code: string): Response =>
  new Response(JSON.stringify({ code, message: "" }), { status });
const cut = (): Response =>
  new Response(new ReadableStream({ start: (c) => c.error(new TypeError("network error")) }), {
    status: 200,
  });
const lost = (): Response => {
  throw new TypeError("Failed to fetch");
};
// Another person, or the proxy: before the server looks at the key; and one that broke, and undid it.
const undone: Partial<Record<Try, () => Response>> = {
  other: () => json(409, "account_changed"),
  proxy: () => new Response("<html>", { status: 502 }),
  failed: () => json(500, "server_failure"),
};
// Done, and how its answer comes.
const answers: Partial<Record<Try, () => Response>> = { lost, cutBody: cut };

const shop = (path: string, tries: Try[]) => {
  const done = new Set<string>();
  toastSettings.reachOf = reachOf;
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("fetch", async (_: string, init: RequestInit): Promise<Response> => {
    const how = tries.shift() ?? "ok";
    const nothing = undone[how];
    if (nothing) return nothing();
    done.add(String(new Headers(init.headers).get("Idempotency-Key")));
    return (answers[how] ?? (() => new Response("{}")))();
  });
  return { done, send: sameKey((key) => http.post(path, {}, key)) };
};

// Any action goes the same way: a sale, or a payment of an account.
describe.each(["/api/sell/charge", "/api/customers/charge"])("%s", (path) => {
  it.each<[Try[]]>([
    [["lost"]],
    [["lost", "proxy", "failed"]],
    // Its answer began to come, and was cut.
    [["cutBody"]],
    // The answer lost; another person came in on another tab; the first one came back.
    [["lost", "other"]],
    [["lost", "other", "failed"]],
    [["cutBody", "other", "other"]],
  ])("ADR-0028 §6: %j, and then saved: once", async (tries) => {
    const { done, send } = shop(path, [...tries]);
    for (let left = tries.length; left > 0; left -= 1) await send().catch(() => undefined);
    await send();
    expect(done.size).toBe(1);
  });
});
