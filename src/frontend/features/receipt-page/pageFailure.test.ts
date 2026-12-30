// RF-RS-70 RF-RS-72: every way the page may fail says what to do, and nothing of the receipt.
import { expect, it } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { pageFailure, type PageStep } from "./pageFailure";

const http = (status: number, code: string | null = null, kind: "offline" | "saveFailed" = "saveFailed") =>
  new HttpError({ kind, status, code, message: "" });
const named = (name: string): Error => Object.assign(new Error(name), { name });

it.each<[unknown, PageStep, RegExp]>([
  [
    http(403, "receipt_closed"),
    "open",
    /^No se pudo abrir\. .* pedile a tu empleador que te lo mande de nuevo\.$/,
  ],
  [http(410, "phone_code_gone"), "read", /^Ese código ya no sirve\./],
  [http(410, "phone_code_gone"), "link", /te muestren otro\.$/],
  [http(400, "phone_not_linked"), "link", /^No se pudo vincular\./],
  [http(409, "payslip_too_many_phones"), "link", /^Ya tenés dos celulares/],
  [http(429, "too_many_attempts"), "open", /^Se probó muchas veces\. Esperá 15 minutos/],
  [http(500, "internal"), "open", /^Algo falló de nuestro lado\./],
  [http(0, null, "offline"), "open", /^No hay conexión\./],
  [named("NotAllowedError"), "open", /^No se llegó a poner la huella\. .* pedile a tu empleador/],
  [named("NotAllowedError"), "link", /otro código\.$/],
  [named("InvalidStateError"), "link", /^Este celular ya está vinculado\./],
  [named("NotSupportedError"), "open", /^Este navegador no puede pedir la huella\./],
])("RF-RS-72: %s while it goes to «%s» reads %s", (error, step, text) => {
  expect(pageFailure(error, step)).toMatch(text);
});
