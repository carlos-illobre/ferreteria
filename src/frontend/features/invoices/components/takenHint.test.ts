// CU-15 RF-GE-10: what the photo of an invoice says while it is read, and with no AI chosen.
import { afterEach, expect, it } from "vitest";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { takenHint } from "./takenHint";

afterEach(() => void (aiSpend.value = "ok"));

it("RF-GE-10: it promises a reading only if an AI reads it", () => {
  expect(takenHint()).toBe("Leyendo la factura…");
  aiSpend.value = "notChosen";
  expect(takenHint()).toBe("Guardando la foto…");
});
