// One error shape (ADR-0028 §7, ADR-0046 §3) and the hook that sees every answered error (ADR-0052 §4 and §6), on a
// bare Hono app with an invented host error.
import { Hono, type Env } from "hono";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./apiError";
import { answerNotFound, createAnswerError, type AnswerErrorOptions, type Answered } from "./answerError";

class HostError extends Error {}

const appWith = (options?: AnswerErrorOptions<Env>): Hono => {
  const app = new Hono();
  app.onError(createAnswerError(options));
  app.notFound(answerNotFound);
  app.use("/api/*", async (c, next) => {
    if (c.req.header("refuse")) throw new ApiError(403, "foreign_origin", "Refused before the route.");
    await next();
  });
  return app
    .post("/api/sell/:id", (c) => {
      throw c.req.header("host-error")
        ? new HostError("host")
        : new ApiError(409, "sale_changed", "Someone changed the sale.");
    })
    .post("/api/broken", () => {
      throw new Error("disk full");
    });
};

const answer = async (app: Hono, path: string, headers: Record<string, string> = {}): Promise<unknown[]> => {
  const response = await app.request(path, { method: "POST", headers });
  return [response.status, await response.json()];
};

const quietLog = (): ReturnType<typeof vi.spyOn> => vi.spyOn(console, "error").mockImplementation(() => {});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createAnswerError", () => {
  it("ADR-0028 §7: an ApiError answers { code, message } with its status", async () => {
    expect(await answer(appWith(), "/api/sell/12")).toEqual([
      409,
      { code: "sale_changed", message: "Someone changed the sale." },
    ]);
  });

  it("ADR-0046 §3: any other error is logged and answers 500 server_failure without its details", async () => {
    const log = quietLog();
    expect(await answer(appWith(), "/api/broken")).toEqual([
      500,
      { code: "server_failure", message: "The server could not answer." },
    ]);
    expect(log).toHaveBeenCalledWith(new Error("disk full"));
  });

  it("ADR-0054 §2: refusalOf answers an error of the host with its own body", async () => {
    const refusalOf = (error: Error) =>
      error instanceof HostError
        ? { status: 403 as const, body: { code: "no_permission", message: "Not yours.", permission: "x" } }
        : undefined;
    expect(await answer(appWith({ refusalOf }), "/api/sell/12", { "host-error": "1" })).toEqual([
      403,
      { code: "no_permission", message: "Not yours.", permission: "x" },
    ]);
  });

  it("ADR-0046 §3: an error refusalOf does not name is a server failure", async () => {
    quietLog();
    const [status] = await answer(appWith({ refusalOf: () => undefined }), "/api/sell/12", {
      "host-error": "1",
    });
    expect(status).toBe(500);
  });
});

describe("onAnswered", () => {
  const recorded = (): { seen: Answered[]; onAnswered: (answered: Answered) => Promise<void> } => {
    const seen: Answered[] = [];
    // Records only after a pause, so the test proves the answer waits for it.
    const onAnswered = async (answered: Answered): Promise<void> => {
      await new Promise((resolve) => setImmediate(resolve));
      seen.push(answered);
    };
    return { seen, onAnswered };
  };

  it("ADR-0052 §4: it is awaited and gets a failure with its declared route, never the ids", async () => {
    quietLog();
    const { seen, onAnswered } = recorded();
    await answer(appWith({ onAnswered }), "/api/broken");
    expect(seen).toEqual([
      {
        status: 500,
        code: "server_failure",
        route: "POST /api/broken",
        error: new Error("disk full"),
        isFailure: true,
      },
    ]);
    await answer(appWith({ onAnswered }), "/api/sell/12", { "host-error": "1" });
    expect(seen[1]).toMatchObject({ route: "POST /api/sell/:id", isFailure: true });
  });

  it.each([
    ["the route", {}, { status: 409, code: "sale_changed" }],
    ["a middleware before the route", { refuse: "1" }, { status: 403, code: "foreign_origin" }],
  ])("ADR-0052 §6: a refusal from %s names the route the request was for", async (_, headers, expected) => {
    const { seen, onAnswered } = recorded();
    await answer(appWith({ onAnswered }), "/api/sell/12", headers);
    expect(seen).toEqual([
      { ...expected, route: "POST /api/sell/:id", error: expect.any(ApiError), isFailure: false },
    ]);
  });

  it("ADR-0052 §6: a refusal on an address with no route names the middleware's pattern", async () => {
    const { seen, onAnswered } = recorded();
    await answer(appWith({ onAnswered }), "/api/nothing/12", { refuse: "1" });
    expect(seen[0]?.route).toBe("POST /api/*");
  });

  it("ADR-0052 §6: it also gets the host's context", async () => {
    const onAnswered = vi.fn();
    await answer(appWith({ onAnswered }), "/api/sell/12");
    expect(onAnswered.mock.calls[0]?.[1].req.path).toBe("/api/sell/12");
  });

  it.each([
    [
      "throws",
      () => {
        throw new Error("hook broke");
      },
    ],
    ["rejects", () => Promise.reject(new Error("hook broke"))],
  ])("ADR-0054 §2: when it %s, it is logged and the answer is the same", async (_, onAnswered) => {
    const log = quietLog();
    expect(await answer(appWith({ onAnswered }), "/api/sell/12")).toEqual([
      409,
      { code: "sale_changed", message: "Someone changed the sale." },
    ]);
    expect(log).toHaveBeenCalledWith(new Error("hook broke"));
  });
});

describe("answerNotFound", () => {
  it("ADR-0028 §7: an address with no route answers 404 not_found, without calling onAnswered", async () => {
    const onAnswered = vi.fn();
    expect(await answer(appWith({ onAnswered }), "/nothing")).toEqual([
      404,
      { code: "not_found", message: "Nothing here." },
    ]);
    expect(onAnswered).not.toHaveBeenCalled();
  });
});
