// RNF-29 CU-01 (S11 NEW-4): the session the person left opens nothing more in this browser though the server still has it
// (slow, or out of reach): whoever finds it closes it; another session, or the same one with a new fingerprint, goes in.
// Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "@features/login/api";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { leftSession } from "@features/login/leftSession";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import type { SignedInAccount } from "@shared/login/types";
import { HttpError } from "@lib/http/HttpError";
import { accountNow, endSession } from "./accountNow";
import { fakeLocks } from "./turnsFixtures";
import { keptPosts } from "./keptPosts";
import { holdWhile } from "./turns";

vi.mock("@features/login/mocks/api", { spy: true });

vi.mock("./keptPosts", () => ({ keptPosts: { send: vi.fn(async () => undefined), say: vi.fn() } }));

const EMAIL = "usuario1@ejemplo.com";
const offline = { kind: "offline" as const, status: 0, code: null, message: "" };
// The server has none.
const gone = (): void =>
  void vi
    .mocked(api.getAccount)
    .mockRejectedValue(new HttpError({ kind: "sessionExpired", status: 401, code: null, message: "" }));
// The server's session of this browser.
const serverHas = (sessionRef: string | null): SignedInAccount => {
  const account = {
    account: { name: "", email: EMAIL, initials: "" },
    fingerprint: null,
    permissions: [],
    sessionRef,
  };
  vi.mocked(api.getAccount).mockResolvedValue(account);
  return account;
};
const noNetwork = (): void => void vi.mocked(api.deleteSession).mockRejectedValueOnce(new Error("offline"));
const leaving = { who: "me", sent: Promise.resolve() };
const isNobody = { kind: "sessionExpired", code: null };

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
  vi.stubGlobal("navigator", { locks: fakeLocks() });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.mocked(api.deleteSession).mockReset();
  vi.mocked(keptPosts.send).mockImplementation(async () => undefined);
});

describe("the session the person left", () => {
  it("S11 NEW-4: another tab waits for the one closing it, which sends first what waited, and goes in with nothing", async () => {
    serverHas("left");
    vi.mocked(api.deleteSession).mockImplementation(async () => gone());
    let send = (): void => undefined;
    const sent = new Promise<void>((resolve) => (send = resolve));
    const ended = endSession({ ref: "left", who: "me", sent });
    const other = expect(accountNow()).rejects.toMatchObject(isNobody);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(api.deleteSession).not.toHaveBeenCalled();
    send();
    await Promise.all([ended, other]);
    expect(api.deleteSession).toHaveBeenCalledTimes(1);
  });

  it("S11 NEW-7: what another tab has on its way, and what is kept of theirs, goes before the session does", async () => {
    serverHas("left");
    let settle = (): void => undefined;
    holdWhile(new Promise((resolve) => (settle = resolve)));
    const order: string[] = [];
    vi.mocked(keptPosts.send).mockImplementation(async (who) => void order.push(who));
    vi.mocked(api.deleteSession).mockImplementation(async () => void order.push("closed"));
    const ended = endSession({ ref: "left", ...leaving });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(order).toEqual([]);
    settle();
    await ended;
    expect(order).toEqual([accountMark(EMAIL), "closed"]);
    // Whoever leaves is told what could not go.
    expect(keptPosts.say).toHaveBeenCalledExactlyOnceWith("me");
  });

  it("S11 NEW-6: «Salir» before knowing who is in: whichever session answers next is the one left, until closed or someone signs in", async () => {
    const mine = serverHas("mine");
    noNetwork();
    await endSession({ ref: undefined, who: null, sent: leaving.sent });
    expect(keptPosts.say).not.toHaveBeenCalled();
    await expect(accountNow()).rejects.toMatchObject(isNobody);
    // Closed: the next one is another.
    await expect(accountNow()).resolves.toBe(mine);
    noNetwork();
    await endSession({ ref: undefined, who: null, sent: leaving.sent });
    leftSession.comeBack();
    await expect(accountNow()).resolves.toBe(mine);
    noNetwork();
    await endSession({ ref: undefined, who: null, sent: leaving.sent });
    gone();
    await expect(accountNow()).rejects.toMatchObject({ status: 401 });
    await expect(accountNow()).rejects.toMatchObject({ status: 401 });
    serverHas("mine");
    await expect(accountNow()).resolves.toMatchObject({ sessionRef: "mine" });
  });

  it("S11 NEW-4: somebody signed in while the one who left was still leaving: theirs is not closed", async () => {
    const mine = serverHas("mine");
    await endSession({ ref: "left", ...leaving });
    expect(api.deleteSession).not.toHaveBeenCalled();
    vi.mocked(api.getAccount).mockRejectedValueOnce(new HttpError({ ...offline }));
    await expect(accountNow()).rejects.toMatchObject({ kind: "offline" });
    await expect(accountNow()).resolves.toBe(mine);
  });

  it("S11 NEW-4: it could not be closed: the next one that finds it closes it, or stays out all the same", async () => {
    serverHas("left");
    noNetwork();
    await endSession({ ref: "left", ...leaving });
    noNetwork();
    await expect(accountNow()).rejects.toMatchObject(isNobody);
    await expect(accountNow()).rejects.toMatchObject(isNobody);
    expect(api.deleteSession).toHaveBeenCalledTimes(3);
  });

  it("another session goes in, also one that came in while this waited its turn, and is not closed", async () => {
    const mine = serverHas("mine");
    await endSession({ ref: "left", ...leaving });
    await expect(accountNow()).resolves.toBe(mine);
    vi.mocked(api.getAccount).mockResolvedValueOnce({ ...mine, sessionRef: "left" });
    await expect(accountNow()).resolves.toBe(mine);
    expect(api.deleteSession).not.toHaveBeenCalled();
  });

  it("RF-US-09: the phone's fingerprint brings the same session back", async () => {
    const same = serverHas("left");
    noNetwork();
    await endSession({ ref: "left", ...leaving });
    leftSession.comeBack();
    await expect(accountNow()).resolves.toBe(same);
  });

  it("S11 NEW-4: one from before the sessions had a name stays out too, and a new one goes in", async () => {
    serverHas(null);
    noNetwork();
    await endSession({ ref: null, ...leaving });
    await expect(accountNow()).rejects.toMatchObject(isNobody);
    const mine = serverHas("mine");
    await expect(accountNow()).resolves.toBe(mine);
  });

  it("without locks in the browser it does not wait, and nobody goes in either", async () => {
    vi.stubGlobal("navigator", {});
    serverHas("left");
    noNetwork();
    await endSession({ ref: "left", ...leaving });
    await expect(accountNow()).rejects.toMatchObject(isNobody);
  });
});
