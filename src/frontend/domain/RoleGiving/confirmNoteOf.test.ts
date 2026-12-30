// RF-US-29 (ADR-0047 §8): the roles sheet warns before every change that asks to confirm who acts, also the roles of
// someone who has Administrador (fixed.rolesOfAdmin, audit UI-13), and only then.
import { describe, expect, it } from "vitest";
import type { AuthorizedUser } from "@shared/admin/types";
import { confirmNoteOf } from "./confirmNoteOf";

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

const FIXED = "Para dar o quitar un rol del sistema te pedimos que confirmes que sos vos.";
const OF_ADMIN =
  "Para cambiar los roles de alguien que tiene Administrador te pedimos que confirmes que sos vos.";

describe("the roles sheet's warning before a change of power", () => {
  it("RF-US-29: giving or taking a fixed role, to anyone", () => {
    expect(confirmNoteOf(other, ["admin"])).toBe(FIXED);
    expect(confirmNoteOf(you, ["superAdmin"])).toBe(FIXED);
    expect(confirmNoteOf(otherAdmin, ["mostrador", "admin"])).toBe(FIXED);
  });

  it("RF-US-29 (audit UI-13): the common roles of someone else with Administrador", () => {
    expect(confirmNoteOf(otherAdmin, ["mostrador"])).toBe(OF_ADMIN);
  });

  it("RF-US-29: one's own common roles, someone else's without Administrador, or no change: nothing", () => {
    expect(confirmNoteOf(you, ["mostrador"])).toBeNull();
    expect(confirmNoteOf(other, ["deposito"])).toBeNull();
    expect(confirmNoteOf(unlisted, ["deposito"])).toBeNull();
    expect(confirmNoteOf(otherAdmin, [])).toBeNull();
  });
});
