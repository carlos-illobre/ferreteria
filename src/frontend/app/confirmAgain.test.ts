// RF-US-29 (ADR-0047 §8) from the app's side, with the real HTTP client on a fake fetch: a change of power the
// server keeps opens the confirmation over the screen; confirmed, the same action goes again; cancelled, it fails as
// cancelled (not as a save) and is not repeated.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { http } from "@lib/http/http";
import { httpSettings, type PendingAction } from "@lib/http/httpSettings";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { personValue } from "@domain/KeptForPerson/personValue";
import {
  answerConfirm,
  confirmAgain,
  hasPendingActions,
  isOnlyPreparing,
  takePendingActions,
} from "./confirmAgain";
import { frameAlerts } from "./frame/frameAlerts";

const fakeFetch = vi.fn<typeof fetch>();
const json = (value: unknown, status = 200): void => {
  fakeFetch.mockResolvedValueOnce(new Response(JSON.stringify(value), { status }));
};
const asked = (): Promise<void> => vi.waitFor(() => expect(frameAlerts.powerConfirm.value).toBe("ask"));

beforeEach(() => {
  vi.stubGlobal("fetch", fakeFetch);
  // This tab's storage, which keeps the actions while the page goes to Google.
  vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage));
  httpSettings.confirmAgain = confirmAgain;
  json({ code: "confirm_needed", message: "Confirm.", permission: "fixed.giveAdmin" }, 403);
});
afterEach(() => {
  answerConfirm(false);
  httpSettings.confirmAgain = null;
  vi.unstubAllGlobals();
  fakeFetch.mockReset();
});

// S6 UI-2: what the tab keeps is for the account the server said is in (personValue).
beforeEach(() => {
  whoIsIn.value = accountMark("usuario1@ejemplo.com");
});
afterEach(() => {
  whoIsIn.value = null;
});

describe("confirming a change of power", () => {
  it("RF-US-29: asks over the screen; once confirmed the gate goes and the action goes again", async () => {
    json({ removed: true });
    const saving = http.post("/api/admin/removeUser", { email: "usuario2@ejemplo.com" });
    await asked();
    answerConfirm(true);
    expect(await saving).toEqual({ removed: true });
    expect(frameAlerts.powerConfirm.value).toBeNull();
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });

  it("RF-US-29: cancelled, the gate goes and the action fails as cancelled, without going again", async () => {
    const saving = http.post("/api/admin/removeUser", { email: "usuario2@ejemplo.com" });
    await asked();
    answerConfirm(false);
    await expect(saving).rejects.toMatchObject({ kind: "cancelled", code: "confirm_needed" });
    expect(fakeFetch).toHaveBeenCalledTimes(1);
  });
});

const action = (roleId: string): PendingAction => ({
  path: "/api/admin/giveRole",
  body: JSON.stringify({ email: "usuario2@ejemplo.com", roleId }),
  key: `key-${roleId}`,
  actedAt: "2026-12-16T14:58:00.000Z",
});

describe("what waits for the confirmation (RF-US-29)", () => {
  it("RF-US-29 (audit UI-8): a second action asked while the gate is open joins the first: one answer for both", async () => {
    const first = confirmAgain([action("admin")]);
    const second = confirmAgain([action("mostrador")]);
    expect(takePendingActions()).toEqual([action("admin"), action("mostrador")]);
    answerConfirm(true);
    expect(await Promise.all([first, second])).toEqual([true, true]);
  });

  it("RF-US-29 (audit UI-8): cancelled, both fail as not confirmed; none is left hanging", async () => {
    const first = confirmAgain([action("admin")]);
    const second = confirmAgain([action("mostrador")]);
    answerConfirm(false);
    expect(await Promise.all([first, second])).toEqual([false, false]);
    expect(hasPendingActions()).toBe(false);
  });

  it("RF-US-29: what an earlier visit left (Back from Google) does not join a new confirmation", async () => {
    void confirmAgain([action("admin")]);
    answerConfirm(false);
    personValue.write("powerAction", JSON.stringify([action("superAdmin")]));
    void confirmAgain([action("mostrador")]);
    expect(takePendingActions()).toEqual([action("mostrador")]);
  });

  it("RF-US-29: the kept actions are taken once; anything else in their place is nothing", () => {
    personValue.write("powerAction", JSON.stringify([action("admin"), action("mostrador")]));
    expect(hasPendingActions()).toBe(true);
    expect(takePendingActions()).toEqual([action("admin"), action("mostrador")]);
    expect(takePendingActions()).toEqual([]);
    for (const other of [
      "{",
      JSON.stringify({ path: "/api/admin/giveRole" }),
      JSON.stringify([{ path: 1 }]),
    ]) {
      personValue.write("powerAction", other);
      expect(hasPendingActions()).toBe(false);
    }
  });
});

describe("joining a gate already open", () => {
  it("RF-US-29: back from Google with another account, an action asked joins what is kept and the notice stays", async () => {
    const kept: PendingAction = {
      path: "/api/secrets/prepare",
      body: "{}",
      key: "k1",
      actedAt: "2026-12-16T14:58:00.000Z",
    };
    personValue.write("powerAction", JSON.stringify([kept]));
    frameAlerts.powerConfirm.value = "otherAccount";
    const asking = confirmAgain([{ ...kept, key: "k2" }]);
    expect(frameAlerts.powerConfirm.value).toBe("otherAccount");
    expect(takePendingActions().map(({ key }) => key)).toEqual(["k1", "k2"]);
    answerConfirm(false);
    expect(await asking).toBe(false);
  });
});

describe("only preparing (ADR-0049 §3.1)", () => {
  it("RF-US-29: only when all that is kept is a preparation; nothing kept is none", () => {
    const one: PendingAction = {
      path: "/api/secrets/prepare",
      body: "{}",
      key: "k",
      actedAt: "2026-12-16T14:58:00.000Z",
    };
    expect(isOnlyPreparing()).toBe(false);
    personValue.write("powerAction", JSON.stringify([{ ...one, isPreparation: true }]));
    expect(isOnlyPreparing()).toBe(true);
    personValue.write("powerAction", JSON.stringify([{ ...one, isPreparation: true }, one]));
    expect(isOnlyPreparing()).toBe(false);
  });
});
