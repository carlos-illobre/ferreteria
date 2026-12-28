// RNF-29 CU-01 (S11 NEW-4): the session the person left opens nothing more in this browser though the server still has it
// (slow, or out of reach): whoever finds it closes it; another session, or the same one with a new fingerprint, goes in.
// Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "@features/login/api";
import { leftSession } from "@features/login/leftSession";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import type { SignedInAccount } from "@shared/login/types";
import { accountNow, endSession } from "./accountNow";

vi.mock("@features/login/mocks/api", { spy: true });

// The server's session of this browser.
const serverHas = (sessionRef: string | null): SignedInAccount => {
  const account = {
    account: { name: "", email: "", initials: "" },
    fingerprint: null,
    permissions: [],
    sessionRef,
  };
  vi.mocked(api.getAccount).mockResolvedValue(account);
  return account;
};
const noNetwork = (): void => void vi.mocked(api.deleteSession).mockRejectedValueOnce(new Error("offline"));
const nothing = async (): Promise<void> => undefined;
const isNobody = { kind: "sessionExpired", code: null };

// The browser's locks: one at a time, in the order they were asked for.
const oneByOne = (): LockManager => {
  let last: Promise<unknown> = Promise.resolve();
  const request = (_name: string, run: () => Promise<unknown>): Promise<unknown> => {
    const turn = last.then(run);
    last = turn.catch(() => undefined);
    return turn;
  };
  return { request } as unknown as LockManager;
};

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
  vi.stubGlobal("navigator", { locks: oneByOne() });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("the session the person left", () => {
  it("S11 NEW-4: another tab waits for the one closing it, which sends first what waited, and goes in with nothing", async () => {
    serverHas("left");
    const order: string[] = [];
    vi.mocked(api.deleteSession).mockImplementation(async () => void order.push("closed"));
    let send = (): void => undefined;
    const ended = endSession(
      "left",
      () => new Promise((sent) => (send = () => sent(void order.push("sent")))),
    );
    const other = expect(accountNow()).rejects.toMatchObject(isNobody);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(order).toEqual([]);
    send();
    await ended;
    await other;
    expect(order.slice(0, 2)).toEqual(["sent", "closed"]);
  });

  it("S11 NEW-4: it could not be closed: the next one that finds it closes it, or stays out all the same", async () => {
    serverHas("left");
    noNetwork();
    await endSession("left", nothing);
    noNetwork();
    await expect(accountNow()).rejects.toMatchObject(isNobody);
    await expect(accountNow()).rejects.toMatchObject(isNobody);
    expect(api.deleteSession).toHaveBeenCalledTimes(3);
  });

  it("another session goes in, also one that came in while this waited its turn, and is not closed", async () => {
    const mine = serverHas("mine");
    await endSession("left", nothing);
    await expect(accountNow()).resolves.toBe(mine);
    vi.mocked(api.getAccount).mockResolvedValueOnce({ ...mine, sessionRef: "left" });
    await expect(accountNow()).resolves.toBe(mine);
    expect(api.deleteSession).toHaveBeenCalledTimes(1);
  });

  it("RF-US-09: the phone's fingerprint brings the same session back", async () => {
    const same = serverHas("left");
    noNetwork();
    await endSession("left", nothing);
    leftSession.comeBack();
    await expect(accountNow()).resolves.toBe(same);
  });

  it("S11 NEW-4: one from before the sessions had a name stays out too, and a new one goes in", async () => {
    serverHas(null);
    noNetwork();
    await endSession(null, nothing);
    await expect(accountNow()).rejects.toMatchObject(isNobody);
    const mine = serverHas("mine");
    await expect(accountNow()).resolves.toBe(mine);
  });

  it("without locks in the browser it does not wait, and nobody goes in either", async () => {
    vi.stubGlobal("navigator", {});
    serverHas("left");
    noNetwork();
    await endSession("left", nothing);
    await expect(accountNow()).rejects.toMatchObject(isNobody);
  });
});
