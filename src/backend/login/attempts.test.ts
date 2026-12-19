// The memory of the limit of attempts stays small (ADR-0031 §8, ADR-0043 §5): past 1000 addresses, the ones whose
// 15 minutes ended are forgotten, and the ones still counting are kept.
import type { Context } from "hono";
import { expect, it } from "vitest";
import type { AppEnv } from "@backend/app/appEnv";
import { attempts } from "./attempts";

const from = (ip: string, at: string): Context<AppEnv> =>
  ({
    env: { peer: { via: "socket" } },
    req: { header: () => ip },
    var: { clock: () => new Date(at) },
  }) as unknown as Context<AppEnv>;

it("ADR-0043 §5: old addresses are forgotten, the counting ones are not", () => {
  for (let index = 0; index < 10; index += 1) attempts.fail(from("192.0.2.200", "2026-12-16T15:10:00.000Z"));
  for (let index = 0; index < 1000; index += 1)
    attempts.fail(from(`10.1.${index >> 8}.${index & 255}`, "2026-12-16T15:00:00.000Z"));
  attempts.fail(from("192.0.2.201", "2026-12-16T15:16:00.000Z"));
  expect(attempts.isBlocked(from("192.0.2.200", "2026-12-16T15:16:00.000Z"))).toBe(true);
  expect(attempts.isBlocked(from("10.1.0.0", "2026-12-16T15:16:00.000Z"))).toBe(false);
});
