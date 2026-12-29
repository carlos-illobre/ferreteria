// RF-CR-08, RF-CR-14, ADR-0049 §3.4: how a mail ended and what the notices of the business Gmail say, word for word; the shape of the keys of its Google project (RNF-30).
import * as v from "valibot";
import { expect, it } from "vitest";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { mailNoticeKinds } from "./mailNoticeKinds";
import { mailStateText } from "./mailStateText";
import { mailUses } from "./mailUses";
import { saveMailClientSchema } from "./schemas";

const now = new Date("2026-12-16T15:00:00.000Z");
const mail = { askedAt: "2026-12-16T13:32:00.000Z", endedAt: null, failure: null };

it.each([
  [{ ...mail, state: "sending" }, "Mandando"],
  [{ ...mail, state: "sent" }, "Mandado a las 10:32"],
  [{ ...mail, state: "sent", endedAt: "2026-12-15T13:32:00.000Z" }, "Mandado el 15/12/2026 a las 10:32"],
  [{ ...mail, state: "failed" }, "No salió: Google no lo aceptó."],
  [{ ...mail, state: "failed", failure: "client" }, "No salió: Google no aceptó las claves del proyecto."],
  [{ ...mail, state: "unknown" }, "No sabemos si salió. Fijate en Enviados del Gmail del negocio."],
  [{ ...mail, state: "notSent" }, "De prueba: no se mandó"],
] as const)("RF-CR-08: %j reads «%s»", (ended, text) => {
  expect(mailStateText(ended, now)).toBe(text);
});

it("ADR-0049 §3.4: each notice says who, never by an email", () => {
  const who = "Usuario de prueba";
  expect(Object.values(mailNoticeKinds).map((kind) => kind.text({ who }))).toEqual([
    "Usuario de prueba cargó las claves de Google del correo del negocio.",
    "Usuario de prueba conectó el Gmail del negocio.",
    "Usuario de prueba desconectó el Gmail del negocio.",
  ]);
  for (const { params } of Object.values(mailNoticeKinds))
    expect(v.safeParse(params, { who: "usuario1@ejemplo.com" }).success).toBe(false);
});

it("RF-CR-02: every use asks for a permission that exists", () => {
  const known = permissionCatalog.permissions.map(({ id }) => id);
  for (const { permission } of Object.values(mailUses)) expect(known).toContain(permission);
});

const id = "123-abc.apps.googleusercontent.com";
it.each([
  [{ id, secret: "secreto-de-prueba" }, true],
  [{ id: ` ${id} `, secret: "s" }, true],
  [{ id: "ejemplo.com", secret: "s" }, false],
  [{ id: `${id}/x`, secret: "s" }, false],
  [{ id, secret: "" }, false],
  [{ id, secret: "con espacio" }, false],
  [{ id, secret: "x".repeat(256) }, false],
])("RNF-30: the keys %j are valid: %s", (keys, expected) => {
  expect(v.safeParse(saveMailClientSchema, keys).success).toBe(expected);
});
