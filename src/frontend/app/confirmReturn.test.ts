// RF-US-29 on the computer (ADR-0047 §8): back from Google, the confirmation opens again only for what this tab kept
// (audit UI-7), and «Guardar el cambio» sends every kept action in turn (audit UI-3) before it says «se guardó».
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { httpSettings, type PendingAction } from "@lib/http/httpSettings";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { personValue } from "@domain/KeptForPerson/personValue";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { answerConfirm, confirmAgain, hasPendingActions } from "./confirmAgain";
import { readConfirmReturn, repeatPendingAction } from "./confirmReturn";
import { frameAlerts } from "./frame/frameAlerts";
import { screenReload } from "./screenReload";

vi.mock("./findScreen", () => ({ findScreen: () => ({ isFrameless: false }) }));

const fakeFetch = vi.fn<typeof fetch>();
const json = (value: unknown, status = 200): void => {
  fakeFetch.mockResolvedValueOnce(new Response(JSON.stringify(value), { status }));
};
const replaceState = vi.fn();

const action = (roleId: string): PendingAction => ({
  path: "/api/admin/giveRole",
  body: JSON.stringify({ email: "usuario2@ejemplo.com", roleId }),
  key: `key-${roleId}`,
  actedAt: "2026-12-16T14:58:00.000Z",
});
const keep = (actions: PendingAction[]): void => personValue.write("powerAction", JSON.stringify(actions));
const backFromGoogle = (result: string): void => {
  vi.stubGlobal("location", { href: `https://ejemplo.com/admin?google=${result}` });
  readConfirmReturn();
};
const pathsSent = (): string[] => fakeFetch.mock.calls.map(([path]) => String(path));

beforeEach(() => {
  vi.stubGlobal("fetch", fakeFetch);
  vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage));
  vi.stubGlobal("history", { state: null, replaceState });
});
afterEach(() => {
  answerConfirm(false);
  httpSettings.confirmAgain = null;
  toastList.value = [];
  vi.unstubAllGlobals();
  fakeFetch.mockReset();
  replaceState.mockReset();
});

const preparation: PendingAction = {
  path: "/api/secrets/prepare",
  body: "{}",
  key: "key-prepare",
  actedAt: "2026-12-16T14:58:00.000Z",
  isPreparation: true,
};

// S6 UI-2: what the tab keeps is for the account the server said is in (personValue).
beforeEach(() => {
  whoIsIn.value = accountMark("usuario1@ejemplo.com");
});
afterEach(() => {
  whoIsIn.value = null;
});

describe("back from Google after a preparation (RF-US-29, ADR-0049 §3.1)", () => {
  it("RF-US-29: confirmed, nothing opens, nothing goes again and nothing says it was saved", () => {
    keep([preparation]);
    backFromGoogle("confirmed");
    expect([frameAlerts.powerConfirm.value, hasPendingActions(), lastToast()]).toEqual([
      null,
      false,
      undefined,
    ]);
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it.each([
    ["notConfirmed", "ask"],
    ["otherAccount", "otherAccount"],
  ])("RF-US-29: %s, it asks again as any change", (result, state) => {
    keep([preparation]);
    backFromGoogle(result);
    expect(frameAlerts.powerConfirm.value).toBe(state);
  });

  it("RF-US-29: with a real change kept too, it opens ready as always", () => {
    keep([preparation, action("admin")]);
    backFromGoogle("confirmed");
    expect(frameAlerts.powerConfirm.value).toBe("ready");
  });
});

describe("back from Google (RF-US-29)", () => {
  it("RF-US-29: with a change kept, it opens ready, ready to save it, and the result leaves the address", () => {
    keep([action("admin")]);
    backFromGoogle("confirmed");
    expect(frameAlerts.powerConfirm.value).toBe("ready");
    expect(String(replaceState.mock.calls[0]?.[2])).toBe("https://ejemplo.com/admin");
  });

  it.each(["confirmed", "notConfirmed", "otherAccount"])(
    "RF-US-29 (audit UI-7): with nothing kept (%s, from a link or Back), nothing opens",
    (result) => {
      backFromGoogle(result);
      expect(frameAlerts.powerConfirm.value).toBeNull();
      expect(replaceState).toHaveBeenCalledOnce();
    },
  );

  it("RF-US-29: an address that is no return from Google is left alone", () => {
    keep([action("admin")]);
    backFromGoogle("in");
    expect(frameAlerts.powerConfirm.value).toBeNull();
    expect(replaceState).not.toHaveBeenCalled();
  });
});

describe("«Guardar el cambio» (RF-US-29)", () => {
  it("RF-US-29 (audit UI-3): every kept action goes, in turn, and only then it says «se guardó»", async () => {
    keep([action("admin"), action("mostrador")]);
    const reloads = screenReload.value;
    let resolveLast: (response: Response) => void = () => undefined;
    json({ roles: ["admin"] });
    fakeFetch.mockReturnValueOnce(new Promise((resolve) => (resolveLast = resolve)));
    const saving = repeatPendingAction();
    await vi.waitFor(() => expect(fakeFetch).toHaveBeenCalledTimes(2));
    expect(lastToast()).toBeUndefined();
    resolveLast(new Response(JSON.stringify({ roles: ["admin", "mostrador"] })));
    await saving;
    expect(pathsSent()).toEqual([action("admin").path, action("mostrador").path]);
    expect(lastToast()).toMatchObject({ text: "Listo: se guardó el cambio", isOk: true });
    expect(screenReload.value).toBe(reloads + 1);
    expect(hasPendingActions()).toBe(false);
  });

  it("RF-GE-02: one that fails says so, and «Reintentar» sends them again", async () => {
    keep([action("admin")]);
    json({ code: "role_changed", message: "Changed." }, 409);
    await repeatPendingAction();
    expect(lastToast()?.text).toBe("No se pudo guardar el cambio");
    const retry = lastToast()?.failure?.onRetry ?? (async () => null);
    json({ code: "role_changed", message: "Changed." }, 409);
    expect(await retry()).toBe(false);
    json({ roles: ["admin"] });
    expect(await retry()).toBe(true);
  });

  it("RF-US-29: the confirmation ran out and the person cancels: no «No se pudo guardar», the gate said it", async () => {
    httpSettings.confirmAgain = confirmAgain;
    keep([action("admin")]);
    json({ code: "confirm_needed", message: "Confirm.", permission: "fixed.giveAdmin" }, 403);
    const saving = repeatPendingAction();
    await vi.waitFor(() => expect(frameAlerts.powerConfirm.value).toBe("ask"));
    answerConfirm(false);
    await saving;
    expect(toastList.value).toEqual([]);
  });
});
