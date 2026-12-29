// The store of the business Gmail (CU-28, RF-CR-04, RF-CR-05, RF-CR-08, RF-CR-09, RF-CR-11, RF-US-29, ADR-0049 §3.1): its keys, connecting, disconnecting and «Probar», with what fails or is not
// confirmed; and what the address says back from Google.
import { h } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import * as api from "./api";
import { createGmail } from "./createGmail";
import { gmailActions } from "./gmailActions";
import { GmailContext, type GmailStore } from "./GmailContext";
import { gmailReturn } from "./gmailReturn";
import { mailMockData, type MailScenario } from "./mocks/mailMockData";
import { loaded } from "./secretsTestStore";
import { useGmail } from "./useGmail";

vi.mock("./mocks/api", { spy: true });
toastSettings.isCancelled = isCancelledRequest;

const keys = { id: "123-de-prueba.apps.googleusercontent.com", secret: "secreto-de-prueba" };
const onChanged = vi.fn();
const refused = (code: string): HttpError =>
  new HttpError({ kind: "saveFailed", status: 409, code, message: "No." });
const gmail = (scenario: MailScenario): GmailStore => {
  const store = createGmail(mailMockData[scenario](), null);
  return { ...store, ...gmailActions(store, onChanged) };
};
let device: Storage;

beforeEach(() => {
  device = memoryStorage({ length: 0 } as Storage);
  vi.stubGlobal("sessionStorage", device);
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  toastList.value = [];
});

describe("the keys of the Google project", () => {
  it("RF-US-29: the window opens once confirmed; kept, it closes, says so and the notices are asked again", async () => {
    const store = gmail("noClient");
    await store.askClient();
    expect([store.open.value, vi.mocked(api.saveSecretReady).mock.calls.length]).toEqual(["client", 1]);
    await store.saveClient(keys);
    expect([store.open.value, store.data.value.connection, store.isBusy.value]).toEqual([
      null,
      "disconnected",
      false,
    ]);
    expect(lastToast()?.text).toBe("Claves de Google cargadas.");
    expect([onChanged.mock.calls.length, device.length]).toEqual([1, 0]);
  });

  it("ADR-0049 §3.5: refused by Google, the window stays and says why", async () => {
    const store = gmail("noClient");
    await store.askClient();
    await store.saveClient({ ...keys, secret: "vencida" });
    expect([store.open.value, store.refusal.value]).toEqual(["client", "rejected"]);
    store.close();
    expect([store.open.value, store.refusal.value]).toEqual([null, null]);
  });

  it("ADR-0049 §3.1: not sent, the window says so and keeps them, without a notice that sends them", async () => {
    const store = gmail("noClient");
    vi.mocked(api.saveMailClient).mockRejectedValueOnce(httpFailure("offline"));
    await store.saveClient(keys);
    expect([store.hasFailed.value, lastToast()]).toEqual([true, undefined]);
  });

  it("RF-US-29: the confirmation ran out: confirmed again they wait for one more tap; not confirmed, nothing failed", async () => {
    const store = gmail("noClient");
    vi.mocked(api.saveMailClient).mockRejectedValue(refused("confirm_needed"));
    await store.saveClient(keys);
    expect([store.isConfirmedAgain.value, store.hasFailed.value]).toEqual([true, false]);
    vi.mocked(api.saveSecretReady).mockRejectedValueOnce(httpFailure("cancelled"));
    await store.saveClient(keys);
    expect([store.isConfirmedAgain.value, store.hasFailed.value]).toEqual([false, false]);
    vi.mocked(api.saveMailClient).mockReset();
  });
});

describe("connecting and disconnecting", () => {
  it("CU-28: «Conectar» leaves for Google; without connection it says so", async () => {
    const store = gmail("disconnected");
    vi.mocked(api.getMailConnect).mockRejectedValueOnce(httpFailure("offline"));
    await store.connect();
    expect([lastToast()?.text, store.isBusy.value]).toEqual([
      "No se pudo ir a Google para conectar el Gmail",
      false,
    ]);
  });

  it("RF-CR-05: disconnected, the window closes, it says so and the notices are asked again", async () => {
    const store = gmail("connected");
    store.open.value = "disconnect";
    await store.disconnect();
    expect([store.open.value, store.data.value.mailbox]).toEqual([null, null]);
    expect(lastToast()?.text).toBe("Gmail del negocio desconectado.");
    expect(onChanged).toHaveBeenCalledTimes(1);
  });
});

describe("«Probar»", () => {
  it("RF-CR-08 RF-CR-09: one tap asks once, and the row says how it ended", async () => {
    const store = gmail("connected");
    await store.test();
    expect(api.saveMailTest).toHaveBeenCalledTimes(1);
    expect(store.data.value.lastTest?.text).toBe("Mandado a las 10:32");
  });

  it.each([
    ["mail_day_limit", "Hoy ya no se pueden mandar más correos."],
    ["mail_not_connected", "El correo no está conectado."],
  ])("RF-CR-11 RF-CR-13: refused with %s it says «%s», and the row is asked again", async (code, text) => {
    const store = gmail("connected");
    vi.mocked(api.saveMailTest).mockRejectedValueOnce(refused(code));
    vi.mocked(api.getMail).mockResolvedValueOnce(mailMockData.disconnected());
    await store.test();
    expect([lastToast()?.text, store.data.value.connection]).toEqual([text, "disconnected"]);
  });

  it("RF-GE-02: any other failure offers «Reintentar», with the same key", async () => {
    const store = gmail("connected");
    vi.mocked(api.saveMailTest).mockRejectedValueOnce(new Error("lost"));
    await store.test();
    expect(lastToast()?.text).toBe("No se pudo pedir el correo de prueba");
  });
});

describe("back from Google", () => {
  const replaceState = vi.fn();
  it.each([
    ["?mail=connected", "connected", "connected"],
    ["?mail=connected", "disconnected", null],
    ["?mail=sharedAccount", "disconnected", "sharedAccount"],
    ["?mail=noSending", "closed", null],
    ["?mail=toString", "connected", null],
    ["", "connected", null],
  ] as const)("CU-28: %j with the mailbox %s says %s", (query, connection, expected) => {
    vi.stubGlobal("location", { href: `https://ejemplo.com/secrets${query}` });
    vi.stubGlobal("history", { state: null, replaceState });
    expect(gmailReturn(connection)).toBe(expected);
    if (expected) expect(String(replaceState.mock.lastCall?.[2])).toBe("https://ejemplo.com/secrets");
  });
});

describe("the screen's own store", () => {
  it("ADR-0049 §3.4: the notices are asked again; without an answer it keeps what it had", async () => {
    const store = loaded("empty");
    await store.refresh();
    expect(store.data.value.notices).toHaveLength(1);
    vi.mocked(api.getSecrets).mockRejectedValueOnce(httpFailure("offline"));
    await store.refresh();
    expect(store.data.value.notices).toHaveLength(1);
  });

  it("CU-28: the row and its windows read the same store", () => {
    const store = gmail("connected");
    expect(runHook(useGmail, (inner) => h(GmailContext.Provider, { value: store }, inner))).toBe(store);
  });
});
