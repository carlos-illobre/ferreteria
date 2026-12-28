// RNF-29 RF-US-24 (ADR-0047 §3; S1 UI-1, UI-2): what the device keeps and what the screen shows follow who is in
// and what they may do now.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { catalogReader } from "@domain/DeviceCatalog/deviceCatalog";
import { personValue } from "@domain/KeptForPerson/personValue";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import type { PermissionId } from "@modules/access/shared/types";
import type { SignedInAccount } from "@shared/login/types";
import { answerConfirm, confirmAgain } from "./confirmAgain";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { followAccount } from "./followAccount";
import { keptPosts } from "./keptPosts";
import { frameAlerts } from "./frame/frameAlerts";
import { screenReload } from "./screenReload";

vi.mock("@domain/DeviceCatalog/deviceCatalog", () => ({ catalogReader: vi.fn(async () => undefined) }));

const SALE = "ferrebress-sale";
const DRAWING = "ferrebress-diagram";
const seller: PermissionId[] = ["sell.charge", "products.view"];

const account = (email: string, permissions: PermissionId[]): SignedInAccount => ({
  account: { name: "Usuario de prueba", email, initials: "UP" },
  fingerprint: null,
  permissions,
  sessionRef: null,
});

const storage = (): Storage => {
  const stored = new Map<string, string>();
  return {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  } as Storage;
};

const nobody = { email: "", permissions: null };
const first = "usuario1@ejemplo.com";
const second = "usuario2@ejemplo.com";

beforeEach(() => {
  vi.stubGlobal("localStorage", storage());
  vi.stubGlobal("sessionStorage", storage());
  whoIsIn.value = accountMark(first);
  personValue.write(SALE, "{}");
  screenReload.value = 0;
});
afterEach(() => {
  toastList.value = [];
  waitingSends.clear();
  answerConfirm(false);
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

afterEach(() => {
  whoIsIn.value = null;
});

describe("followAccount", () => {
  it("RNF-29: the first account on a device keeps what it has and the screen stays", () => {
    followAccount(nobody, account(first, seller));
    expect(catalogReader).toHaveBeenCalledWith(true, false);
    expect(personValue.read(SALE)).toBe("{}");
    expect(screenReload.value).toBe(0);
  });

  it("S1 UI-1 RNF-29: another account on a device someone else used last forgets the catalog and the sale", () => {
    followAccount(nobody, account(first, seller));
    followAccount(nobody, account(second, seller));
    expect(catalogReader).toHaveBeenLastCalledWith(true, true);
    expect(personValue.read(SALE)).toBeNull();
    expect(screenReload.value).toBe(0);
  });

  it("S1 UI-1 RNF-29: the same account again, with the page opened anew, keeps them", () => {
    followAccount(nobody, account(first, seller));
    followAccount(nobody, account(first, seller));
    expect(catalogReader).toHaveBeenLastCalledWith(true, false);
    expect(personValue.read(SALE)).toBe("{}");
  });

  it("S1 UI-2 RF-US-10: another account signing in over the screen forgets them and opens the screen again", () => {
    followAccount(nobody, account(first, seller));
    followAccount({ email: first, permissions: new Set(seller) }, account(second, seller));
    expect(catalogReader).toHaveBeenLastCalledWith(true, true);
    expect(personValue.read(SALE)).toBeNull();
    expect(screenReload.value).toBe(1);
  });

  it("S1 UI-1 RF-US-24: without «Vender» nor any finder the sale and the catalog go", () => {
    followAccount(nobody, account(first, seller));
    followAccount({ email: first, permissions: new Set(seller) }, account(first, ["reports.view"]));
    expect(catalogReader).toHaveBeenLastCalledWith(false, false);
    expect(personValue.read(SALE)).toBeNull();
    expect(screenReload.value).toBe(1);
  });

  it("S1 UI-2 RF-US-24: a change of permissions opens the screen again; the same ones do not", () => {
    followAccount(nobody, account(first, seller));
    followAccount({ email: first, permissions: new Set(seller) }, account(first, [...seller].reverse()));
    expect(screenReload.value).toBe(0);
    followAccount(
      { email: first, permissions: new Set(seller) },
      account(first, ["sell.charge", "count.save"]),
    );
    expect(screenReload.value).toBe(1);
    followAccount({ email: first, permissions: new Set(seller) }, account(first, ["sell.charge"]));
    expect(screenReload.value).toBe(2);
    expect(personValue.read(SALE)).toBe("{}");
  });

  it("RNF-29 RF-PN-06: the unsaved diagram goes with another account or without «Cambiar procesos»", () => {
    const drawer: PermissionId[] = ["processes.view", "processes.edit"];
    personValue.write(DRAWING, "{}");
    followAccount(nobody, account(first, drawer));
    expect(personValue.read(DRAWING)).toBe("{}");
    followAccount({ email: first, permissions: new Set(drawer) }, account(first, ["processes.view"]));
    expect(personValue.read(DRAWING)).toBeNull();
    personValue.write(DRAWING, "{}");
    followAccount({ email: first, permissions: new Set(drawer) }, account(second, drawer));
    expect(personValue.read(DRAWING)).toBeNull();
  });

  it("RF-US-29 (S1 UI-8): a change of power of the one before waiting for its confirmation is dropped, never made for another", async () => {
    followAccount(nobody, account(first, seller));
    const waiting = confirmAgain();
    followAccount({ email: first, permissions: new Set(seller) }, account(second, seller));
    expect(await waiting).toBe(false);
    expect(frameAlerts.isConfirmAsked.value).toBe(false);
  });

  it("RF-US-29: the same account keeps what waits for its confirmation", () => {
    followAccount(nobody, account(first, seller));
    void confirmAgain();
    followAccount(nobody, account(first, seller));
    expect(frameAlerts.isConfirmAsked.value).toBe(true);
  });

  it("RF-GE-05 RF-US-10 ADR-0027 §3 (S3 PAN-1): another account finds no «Reintentar» nor «Deshacer» of the one before, and nothing goes in its name; the same account keeps them", () => {
    const send = vi.fn(async () => true);
    followAccount(nobody, account(first, seller));
    showFailure({ text: "No se pudo borrar la clave", retriedText: "Clave borrada.", onRetry: send });
    const toast = { text: "Se anotó «Agua»", isOk: true };
    sendWithUndo({ toast, send, undo: vi.fn(), failedText: "No se pudo", savedText: "Se guardó" });
    followAccount({ email: first, permissions: new Set(seller) }, account(first, seller));
    expect([toastList.value.length, waitingSends.size]).toEqual([2, 1]);
    followAccount({ email: first, permissions: new Set(seller) }, account(second, seller));
    expect([toastList.value, waitingSends.size, send.mock.calls]).toEqual([[], 0, []]);
  });
});

describe("what the one before was told was done (S11 NEW-7)", () => {
  it("is kept as theirs when another account comes in, and nobody else's page keeps anything", () => {
    const keep = vi.spyOn(keptPosts, "keep");
    followAccount(nobody, account(first, seller));
    expect(keep).not.toHaveBeenCalled();
    followAccount({ email: first, permissions: new Set(seller) }, account(second, seller));
    expect(keep).toHaveBeenCalledExactlyOnceWith(accountMark(first));
  });
});
