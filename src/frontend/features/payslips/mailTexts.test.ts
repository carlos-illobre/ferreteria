// RF-RS-31 RF-RS-36 RF-RS-40 RF-RS-43 RF-CR-08: how the mails of a receipt read, whom to tell when it is voided, and sending one: never that it arrived.
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import type { ShownMail } from "@modules/mailer/shared/types";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { SentReceipt } from "@shared/payslips/types";
import * as api from "./api";
import { createReceipt } from "./createReceipt";
import { isUnopened, lastMailText, linkText, mailText, warnTexts } from "./mailTexts";
import { receipts } from "./mocks/receipts";

vi.mock("./mocks/api", { spy: true });
const all = receipts.all;
afterEach(() => {
  receipts.all = all;
  toastList.value = [];
  vi.clearAllMocks();
});

const at = "2027-01-04T13:32:00.000Z";
const mail = (changes: Partial<ShownMail>): ShownMail => ({
  ...{ id: "m", targetId: "r", state: "sent", failure: null, to: "empleado1@ejemplo.com", subject: "" },
  ...{ attachmentName: null, askedAt: at, endedAt: at, ...changes },
});

describe("the texts", () => {
  it.each<[Partial<ShownMail>, string, string]>([
    [{}, "Mandado 04/01/2027", "Mandado el 04/01/2027 10:32 a empleado1@ejemplo.com"],
    [{ state: "sending" }, "Mandando", "Mandando a empleado1@ejemplo.com"],
    [
      { state: "failed", failure: "client" },
      "No salió",
      "No salió a empleado1@ejemplo.com: Google no aceptó las claves del proyecto.",
    ],
    [{ state: "failed" }, "No salió", "No salió a empleado1@ejemplo.com: Google no lo aceptó."],
    [
      { state: "unknown" },
      "No se sabe",
      "No sabemos si salió a empleado1@ejemplo.com. Fijate en Enviados del Gmail del negocio.",
    ],
    [{ state: "notSent" }, "De prueba", "De prueba: no se mandó"],
  ])("RF-RS-40 RF-RS-43: %j reads «%s» in the list and «%s» on the receipt", (changes, inList, onReceipt) => {
    expect([lastMailText(mail(changes)), mailText(mail(changes))]).toEqual([inList, onReceipt]);
  });

  it("RF-RS-43: without any, a dash", () => {
    expect(lastMailText(null)).toBe("—");
  });

  it("RF-RS-40 RF-RS-72: what became of its link, and where to look for one nobody opened", () => {
    const [openedAt, expiresAt] = ["2026-12-30T13:15:00.000Z", "2027-01-16T02:59:59.999Z"];
    const said = (link: SentReceipt["link"], changes: Partial<ShownMail> = {}): unknown[] => [
      linkText({ ...mail(changes), link }),
      isUnopened({ ...mail(changes), link }),
    ];
    expect(said(null)).toEqual([null, false]);
    expect(said({ state: "live", expiresAt, openedAt: null })).toEqual(["Vence el 15/01/2027.", true]);
    expect(said({ state: "live", expiresAt, openedAt })).toEqual([
      "Lo abrió el 30/12/2026 a las 10:15. Vence el 15/01/2027.",
      false,
    ]);
    expect(said({ state: "expired", expiresAt, openedAt: null })).toEqual(["Venció el 15/01/2027.", false]);
    expect(said({ state: "ended", expiresAt, openedAt: null })).toEqual(["Ese enlace ya no sirve.", false]);
    expect(said({ state: "live", expiresAt, openedAt: null }, { state: "unknown" })[1]).toBe(false);
  });

  it("RF-RS-31: whoever voids it is told to whom it went, and to whom it may have", () => {
    const [ana, other] = ["empleado1@ejemplo.com", "otro@ejemplo.com"];
    expect(warnTexts([mail({}), mail({}), mail({ to: other, state: "unknown" })])).toEqual([
      `Ya se mandó a ${ana}. Avisale que no vale.`,
      `Puede haberle llegado a ${other}. Avisale que no vale.`,
    ]);
    expect(warnTexts([mail({}), mail({ state: "sending" })])).toEqual([
      `Ya se mandó a ${ana}. Avisale que no vale.`,
    ]);
    expect(warnTexts([mail({ state: "failed" }), mail({ state: "notSent" })])).toEqual([]);
  });
});

describe("sending it", () => {
  const to = "empleado1@ejemplo.com";
  const words = { failed: "No se pudo pedir el envío", saved: null, retried: "Pedido." };

  it("RF-RS-36: the receipt shows it, and no notice says more than that", async () => {
    const open = createReceipt(await api.getReceipt("ana-12"));
    await open.decide((ref, key) => api.mailReceipt({ ...ref, to }, key), words);
    expect(open.receipt.value.mail?.sent).toMatchObject([{ state: "sent" }]);
    expect(lastToast()).toBeUndefined();
  });

  it.each([
    ["mail_not_connected", "El correo no está conectado. Imprimilo o descargalo."],
    ["mail_day_limit", "Hoy ya no se pueden mandar más correos. Imprimilo o descargalo."],
    ["payslip_changed", "Otra persona lo cambió recién. Así quedó."],
  ])("RF-CR-11 RF-CR-13 RF-RS-38: refused with %s it says «%s»", async (code, text) => {
    const open = createReceipt(await api.getReceipt("ana-12"));
    const refused = new HttpError({ kind: "saveFailed", status: 409, code, message: code });
    vi.mocked(api.mailReceipt).mockRejectedValueOnce(refused);
    await open.decide((ref, key) => api.mailReceipt({ ...ref, to }, key), words);
    expect(lastToast()?.text).toBe(text);
  });
});
