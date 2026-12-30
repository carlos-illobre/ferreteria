// RF-GE-02 RF-IN-11: the reason a photo was not saved and what to do, when the answer says it; nothing for one unknown.
import { expect, it } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { photoFailure } from "./photoFailure";

const failed = (status: number): HttpError =>
  new HttpError({ kind: "saveFailed", status, code: null, message: "" });

it.each([
  [0, "no hay conexión. Cuando vuelva, tocá «Reintentar»."],
  [413, "la foto pesa demasiado. Probá con una más chica."],
  [502, "el sistema se está reiniciando. Probá de nuevo en un minuto."],
  [500, null],
])("RF-GE-02: %s", (status, reason) => {
  expect(photoFailure(failed(status))).toBe(reason);
});

it("RF-GE-02: a failure that is no answer has no reason", () => {
  expect(photoFailure(new Error("The photo is gone"))).toBeNull();
});
