// ADR-0048 §9 (plan C7): a request to Drive is tried again with a growing wait on a network error or a 5xx, and after
// the setting's retries Drive is unreachable; every other answer of Google is a reason of the copies.
import { afterEach, describe, expect, it, vi } from "vitest";
import { DriveError } from "./driveError";
import { driveFetch } from "./driveFetch";
import { driveRefusal, reply } from "./fakeDriveFiles";
import { driveTestSettings } from "./driveFixtures";

const call = { url: "https://www.googleapis.com/drive/v3/about", init: {}, ok: [200] };

const answering = (...answers: (Response | "network")[]) =>
  vi.fn<typeof fetch>(async () => {
    const answer = answers.shift() ?? reply(200, {});
    if (answer === "network") throw new TypeError("fetch failed");
    return answer;
  });

const deps = (fetcher: typeof fetch, waits: number[] = []) => ({
  fetch: fetcher,
  settings: driveTestSettings,
  wait: async (ms: number) => {
    waits.push(ms);
  },
});

afterEach(() => {
  vi.useRealTimers();
});

describe("driveFetch", () => {
  it("ADR-0048 §9: a network error or a 5xx is tried again, each time waiting twice as long", async () => {
    const waits: number[] = [];
    const fetcher = answering("network", reply(503, {}), reply(500, {}), reply(200, { ok: 1 }));
    const response = await driveFetch(deps(fetcher, waits), call);
    expect(await response.json()).toEqual({ ok: 1 });
    expect(waits).toEqual([2000, 4000, 8000]);
  });

  it("ADR-0048 §9: Google asking to slow down (429) is tried again too", async () => {
    const fetcher = answering(reply(429, {}), reply(200, {}));
    expect((await driveFetch(deps(fetcher), call)).status).toBe(200);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("ADR-0048 §9: after three retries Drive is unreachable, with the last status", async () => {
    const fetcher = answering(...Array.from({ length: 4 }, () => reply(502, {})));
    await expect(driveFetch(deps(fetcher), call)).rejects.toEqual(new DriveError("unreachable", 502));
    expect(fetcher).toHaveBeenCalledTimes(4);
  });

  it("ADR-0048 §9: no answer at all, ever, is unreachable with no status", async () => {
    const fetcher = answering("network", "network", "network", "network");
    await expect(driveFetch(deps(fetcher), call)).rejects.toMatchObject({
      reason: "unreachable",
      status: null,
    });
  });

  it("ADR-0048 §9: every request has a time limit, and a retry may send something else", async () => {
    const fetcher = answering(reply(503, {}), reply(200, {}));
    await driveFetch(deps(fetcher), { ...call, init: { method: "PUT" }, retryInit: { method: "POST" } });
    expect(fetcher.mock.calls.map(([, init]) => init?.method)).toEqual(["PUT", "POST"]);
    expect(fetcher.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it.each([
    ["a full Drive", driveRefusal(403, "storageQuotaExceeded"), "driveFull"],
    ["access taken away", reply(400, { error: "invalid_grant" }), "accessCut"],
    ["any other refusal", driveRefusal(403, "insufficientFilePermissions"), "driveRefused"],
    ["an answer that is not JSON", new Response("<html>", { status: 400 }), "driveRefused"],
  ] as const)("RF-CF-13: %s is that reason, never tried again", async (_, answer, reason) => {
    const fetcher = answering(answer);
    await expect(driveFetch(deps(fetcher), call)).rejects.toMatchObject({ reason, status: answer.status });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("ADR-0048 §9: without a wait passed in, it really waits", async () => {
    vi.useFakeTimers();
    const fetcher = answering(reply(503, {}), reply(200, {}));
    const answered = driveFetch({ fetch: fetcher, settings: driveTestSettings }, call);
    await vi.advanceTimersByTimeAsync(1999);
    expect(fetcher).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect((await answered).status).toBe(200);
  });
});
