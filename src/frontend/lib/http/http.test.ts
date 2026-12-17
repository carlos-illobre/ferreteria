// The HTTP client against a fake fetch (ADR-0046): what each request carries and how each failure is typed
// (ADR-0028 §6–8, ADR-0041 §3; RF-GE-01 to RF-GE-04, RF-US-10).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "./http";
import { HttpError } from "./HttpError";
import { httpSettings } from "./httpSettings";

const fakeFetch = vi.fn<typeof fetch>();
const answer = (body: BodyInit | null, init: ResponseInit = {}): void => {
  fakeFetch.mockResolvedValueOnce(new Response(body, init));
};
const json = (value: unknown, status = 200): void =>
  answer(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } });
const sent = (): { path: unknown; init: RequestInit; headers: Record<string, string> } => {
  const [path, init = {}] = fakeFetch.mock.calls[0] ?? [];
  return { path, init, headers: init.headers as Record<string, string> };
};
const failureOf = (promise: Promise<unknown>): Promise<HttpError> =>
  promise.then(
    () => {
      throw new Error("the request should have failed");
    },
    (error: unknown) => error as HttpError,
  );

beforeEach(() => {
  vi.stubGlobal("fetch", fakeFetch);
  httpSettings.apiVersion = 7;
});
afterEach(() => {
  httpSettings.signInAgain = null;
  vi.unstubAllGlobals();
  fakeFetch.mockReset();
});

describe("http.get (ADR-0028 §2: one request per screen)", () => {
  it("ADR-0028 §2: asks for the screen's data and returns the JSON", async () => {
    json({ total: 1500 });
    expect(await http.get("/api/sell/sell")).toEqual({ total: 1500 });
    expect(sent().path).toBe("/api/sell/sell");
    expect(sent().init.method).toBe("GET");
  });

  it("ADR-0041 §3: every request carries the app's contract version", async () => {
    json({});
    await http.get("/api/sell/sell");
    expect(sent().headers["X-Api-Version"]).toBe("7");
  });

  it("ADR-0028 §5: revalidates every time, so an unchanged answer (304, ETag) reuses the browser's copy", async () => {
    json({});
    await http.get("/api/sell/sell");
    expect(sent().init.cache).toBe("no-cache");
  });

  it("RF-GE-01: a server error is «no se pudo cargar», with the server's code and message", async () => {
    json({ code: "internal", message: "Algo falló" }, 500);
    const error = await failureOf(http.get("/api/sell/sell"));
    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ kind: "loadFailed", status: 500, code: "internal", message: "Algo falló" });
  });

  it("RF-GE-01: a proxy page instead of JSON (502) is still «no se pudo cargar»", async () => {
    answer("<html>Bad Gateway</html>", { status: 502, statusText: "Bad Gateway" });
    const error = await failureOf(http.get("/api/sell/sell"));
    expect(error).toMatchObject({ kind: "loadFailed", status: 502, code: null, message: "Bad Gateway" });
  });
});

describe("http.post (ADR-0028 §2 and §6: one request per action, idempotent)", () => {
  it("ADR-0028 §2: sends the intention as JSON and returns the server's result", async () => {
    json({ saleId: "s1" });
    expect(await http.post("/api/sell/charge", { methodId: "cash" })).toEqual({ saleId: "s1" });
    expect(sent().init).toMatchObject({ method: "POST", body: '{"methodId":"cash"}' });
    expect(sent().headers["Content-Type"]).toBe("application/json");
    expect(sent().headers["X-Api-Version"]).toBe("7");
  });

  it("ADR-0028 §6: each new action carries a new Idempotency-Key", async () => {
    json({});
    json({});
    await http.post("/api/sell/charge", {});
    await http.post("/api/sell/charge", {});
    const [first, second] = fakeFetch.mock.calls.map(
      ([, init]) => (init?.headers as Record<string, string>)["Idempotency-Key"],
    );
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(second).not.toBe(first);
  });

  it("ADR-0028 §6: a retry sends the key of the first attempt, so the server does it once", async () => {
    json({});
    await http.post("/api/sell/charge", {}, "key-of-the-first-attempt");
    expect(sent().headers["Idempotency-Key"]).toBe("key-of-the-first-attempt");
  });

  it("ADR-0027 §3: an action goes with keepalive only while the page is hidden (it may be closing)", async () => {
    json({});
    json({});
    await http.post("/api/sell/charge", {});
    vi.stubGlobal("document", { visibilityState: "hidden" });
    await http.post("/api/sell/charge", {});
    expect(fakeFetch.mock.calls.map(([, init]) => init?.keepalive)).toEqual([false, true]);
  });

  it("ADR-0028 §2: an action that answers nothing (204) resolves with nothing", async () => {
    answer(null, { status: 204 });
    expect(await http.post("/api/orders/cancel", { orderId: "o1" })).toBeUndefined();
  });

  it("RF-GE-02: a rejected action is «no se pudo guardar», with the server's code", async () => {
    json({ code: "invalid", message: "Falta el medio de pago" }, 400);
    const error = await failureOf(http.post("/api/sell/charge", {}));
    expect(error).toMatchObject({ kind: "saveFailed", status: 400, code: "invalid" });
  });
});

describe("http.upload (ADR-0026: images shrunk on the device, sent as they are)", () => {
  const photo = new Blob(["webp bytes"], { type: "image/webp" });

  it("ADR-0026 §1: sends the file as the body, with its own type and a new Idempotency-Key", async () => {
    json({ fileId: "f1" });
    expect(await http.upload("/api/receive/photo", photo)).toEqual({ fileId: "f1" });
    expect(sent().init).toMatchObject({ method: "POST", body: photo });
    expect(sent().headers["Content-Type"]).toBe("image/webp");
    expect(sent().headers["Idempotency-Key"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("ADR-0028 §6: a retried upload sends the key of the first attempt", async () => {
    json({ fileId: "f1" });
    await http.upload("/api/receive/photo", photo, "key-of-the-first-attempt");
    expect(sent().headers["Idempotency-Key"]).toBe("key-of-the-first-attempt");
  });
});

describe("failures every request shares", () => {
  it("RF-GE-03: no answer at all (no network) is «sin conexión»", async () => {
    fakeFetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const error = await failureOf(http.post("/api/sell/charge", {}));
    expect(error).toMatchObject({ kind: "offline", status: 0, code: null });
  });

  it("RF-US-10: 401 is «sesión vencida», whether loading or saving", async () => {
    json({ code: "session", message: "Sesión vencida" }, 401);
    json({ code: "session", message: "Sesión vencida" }, 401);
    expect(await failureOf(http.get("/api/sell/sell"))).toMatchObject({ kind: "sessionExpired" });
    expect(await failureOf(http.post("/api/sell/charge", {}))).toMatchObject({ kind: "sessionExpired" });
  });

  it("RF-US-10: once signed in again over the screen, the request that failed goes again, with the same key", async () => {
    const signInAgain = vi.fn(async () => true);
    httpSettings.signInAgain = signInAgain;
    json({ code: "session_expired", message: "Sign in again." }, 401);
    json({ saved: true });
    expect(await http.post("/api/sell/charge", { total: 1500 }, "first-key")).toEqual({ saved: true });
    expect(signInAgain).toHaveBeenCalledWith("/api/sell/charge");
    const [first, again] = fakeFetch.mock.calls.map(([, init]) => init as RequestInit);
    expect(again).toEqual(first);
  });

  it("RF-US-10: a request the app does not repeat (signing in itself) stays «sesión vencida»", async () => {
    httpSettings.signInAgain = async () => false;
    json({ code: "session_expired", message: "Sign in again." }, 401);
    expect(await failureOf(http.get("/api/login/account"))).toMatchObject({ kind: "sessionExpired" });
    expect(fakeFetch).toHaveBeenCalledTimes(1);
  });

  it("RF-GE-04: 426 is «versión vieja»: the server no longer accepts this app", async () => {
    json({ code: "version", message: "Hay una versión nueva" }, 426);
    expect(await failureOf(http.get("/api/sell/sell"))).toMatchObject({ kind: "oldVersion", status: 426 });
  });

  it("RF-GE-04: any request answered 426, a load or a save, tells the app; no other failure does", async () => {
    const onOldVersion = vi.fn();
    httpSettings.onOldVersion = onOldVersion;
    json({ code: "version", message: "Hay una versión nueva" }, 426);
    json({ code: "version", message: "Hay una versión nueva" }, 426);
    json({ code: "internal", message: "Algo falló" }, 500);
    await failureOf(http.get("/api/sell/sell"));
    await failureOf(http.post("/api/sell/charge", {}));
    await failureOf(http.post("/api/sell/charge", {}));
    expect(onOldVersion).toHaveBeenCalledTimes(2);
  });
});
