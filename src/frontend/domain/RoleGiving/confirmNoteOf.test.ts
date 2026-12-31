// RF-US-29 (ADR-0047 §8): the roles sheet warns before every change that asks to confirm who acts, and
// only then.
import { describe, expect, it } from "vitest";
import type { AuthorizedUser } from "@shared/admin/types";
import { confirmNoteOf, type RoleStep } from "./confirmNoteOf";

const you: AuthorizedUser = {
  email: "usuario1@ejemplo.com",
  lastSeen: "Hoy, 09:02",
  isYou: true,
  roles: ["admin"],
};
const other: AuthorizedUser = {
  email: "usuario2@ejemplo.com",
  lastSeen: "Ayer, 19:40",
  roles: ["mostrador"],
};
const otherAdmin: AuthorizedUser = {
  email: "usuario3@ejemplo.com",
  lastSeen: "Hoy, 08:55",
  roles: ["admin"],
};
const unlisted: AuthorizedUser = { email: "nuevo@ejemplo.com", lastSeen: "Nunca entró" };

const NOTE = "Para hacer este cambio te pedimos que confirmes que sos vos.";

const step = (id: string, permissions: string[] = [], isGiven = true): RoleStep => ({
  role: { id, name: id, description: "", permissions },
  isGiven,
});

describe("the roles sheet's warning before a change of power", () => {
  it("RF-US-29: giving or taking a fixed role, to anyone", () => {
    expect(confirmNoteOf(other, [step("admin")])).toBe(NOTE);
    expect(confirmNoteOf(you, [step("superAdmin")])).toBe(NOTE);
    expect(confirmNoteOf(otherAdmin, [step("mostrador"), step("admin", [], false)])).toBe(NOTE);
  });

  it.each(["users.manage", "users.roles", "users.rolesSelf", "roles.manage"])(
    "RF-US-17 RF-US-29: giving or taking a role with %s, as Administrador",
    (id) => {
      for (const isGiven of [true, false])
        expect(confirmNoteOf(other, [step("cuentas", [id], isGiven)])).toBe(NOTE);
    },
  );

  it("RF-US-29 RF-RS-45: giving a role with the salaries, to others and to oneself; not taking it", () => {
    for (const user of [you, other]) {
      expect(confirmNoteOf(user, [step("rrhh", ["payroll.review"])])).toBe(NOTE);
      expect(confirmNoteOf(user, [step("rrhh", ["payroll.review"], false)])).toBeNull();
    }
  });

  it("RF-US-29: any other role, one's own, somebody else's or an Administrador's, or no change: nothing", () => {
    for (const user of [you, other, unlisted, otherAdmin])
      expect(confirmNoteOf(user, [step("mostrador", ["sell.charge"])])).toBeNull();
    expect(confirmNoteOf(otherAdmin, [])).toBeNull();
  });
});
