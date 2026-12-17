// Who approves the computer's code and the limits (RF-US-02, RF-US-09; ADR-0031 §4 and §8): only the unlocked phone
// session that read it; failures count toward the limit of attempts per address.
import { describe, expect, it } from "vitest";
import type { ComputerCode } from "@shared/login/types";
import { asPhone } from "./testPhone";
import { approve, codeOf, computer, enter, phone, post, read, world } from "./testCode";

describe("who approves", () => {
  it("RF-US-09: a locked phone reads the code but cannot approve it before the fingerprint", async () => {
    const w = await world();
    w.app.setNow("2026-12-17T11:00:00.000Z");
    const later = (await (await w.ask("new", computer({}, w.ip))).json()) as ComputerCode;
    const locked = { ...w, code: later };
    expect((await read(locked)).status).toBe(200);
    expect(await codeOf(await approve(locked))).toEqual([401, "session_expired"]);
  });

  it("RF-US-02: a phone without session cannot read the code", async () => {
    const w = await world();
    const init = post({ code: w.code.code }, w.ip, { Cookie: "" });
    expect(await codeOf(await read(w, init))).toEqual([401, "session_expired"]);
  });

  it("RF-US-02: only the phone that read the code approves it; the computer cannot", async () => {
    const w = await world();
    await read(w);
    const asComputer = post({ code: w.code.code }, w.ip);
    expect(await codeOf(await approve(w, asComputer))).toEqual([403, "phone_only"]);
    await w.app.db.updateTable("session").set({ device: "phone" }).where("device", "=", "computer").execute();
    expect(await codeOf(await approve(w, asComputer))).toEqual([410, "code_expired"]);
    expect(await codeOf(await read(w, asComputer))).toEqual([410, "code_expired"]);
  });

  it("ADR-0028 §6: the same approval sent twice is done once", async () => {
    const w = await world();
    await read(w);
    const again = asPhone(post({ code: w.code.code }, w.ip, { "Idempotency-Key": "same-approval" }));
    const first = await (await approve(w, again)).json();
    expect(await (await approve(w, again)).json()).toEqual(first);
  });
});

describe("limits", () => {
  it("ADR-0031 §8: after 10 failed attempts the address gets 429 until the window ends", async () => {
    const w = await world();
    w.app.setNow("2026-12-16T15:01:00.000Z");
    for (let index = 0; index < 10; index += 1) await read(w);
    expect(await codeOf(await w.ask("new", computer({}, w.ip)))).toEqual([429, "too_many_attempts"]);
    expect(await codeOf(await enter(w))).toEqual([429, "too_many_attempts"]);
  });

  it.each([
    ["read", { code: "too-short" }],
    ["approve", { code: 7 }],
    ["wait", { secret: "x".repeat(43), after: "approved" }],
    ["enter", {}],
  ])("ADR-0028 §3: %s with a body that does not match answers 400", async (path, body) => {
    const w = await world();
    const response = await w.ask(path, phone(body, w.ip));
    expect(await codeOf(response)).toEqual([400, "invalid_body"]);
  });

  it("ADR-0043 §5: past 1000 live codes nobody gets another until some expire", async () => {
    const w = await world();
    let status = 200;
    for (let index = 0; index < 1001 && status === 200; index += 1)
      status = (await w.ask("new", computer({}, w.ip))).status;
    expect(status).toBe(429);
    w.app.setNow("2026-12-16T15:05:00.000Z");
    expect((await w.ask("new", computer({}, w.ip))).status).toBe(200);
    // The rest of the file finds the memory empty again.
    w.app.setNow("2026-12-16T15:10:00.000Z");
    await w.ask("new", computer({}, w.ip));
  });
});
