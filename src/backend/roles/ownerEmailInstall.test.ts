// DEP-8, S1f (RF-US-21, ADR-0047 §9): the installer takes as the owner's email (deploy/app-setup.sh) exactly what the
// app takes (userEmailSchema), so the account that gets the fixed roles can always sign in; and it asks twice.
import { spawnSync } from "node:child_process";
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { userEmailSchema } from "@shared/admin/schemas";

const installerTakes = (email: string, again = email): boolean =>
  spawnSync("bash", ["deploy/app-setup.sh", "check", "--email", email, "--email-again", again]).status === 0;

const appTakes = (email: string): boolean => v.safeParse(userEmailSchema, { email }).success;

const addresses = [
  "usuario1@ejemplo.com",
  " Usuario.Uno+Caja_2@Sub-Dominio.Ejemplo.com.ar ",
  "a-b@x.co",
  `${"a".repeat(240)}@ejemplo.com`,
  `${"a".repeat(243)}@ejemplo.com`,
  "a..b@x.co",
  ".a@x.co",
  "a.@x.co",
  "a@-b.co",
  "a@b-.co",
  "a@b..co",
  "a@b.c",
  "a@b.c0",
  "a@b",
  "<x>@b.co",
  "a'b@x.co",
  "a b@x.co",
  "ä@b.co",
  "a@bä.co",
  "a@@b.co",
  "x');drop/**/table/**/role;--$(touch${IFS}x)`id`@b.co",
  "",
];

describe("the owner's email at install", () => {
  it.each(addresses)("DEP-8: the installer and the app agree on %j", (email) => {
    expect(installerTakes(email)).toBe(appTakes(email));
  });

  it("S1f: the two copies must be the same email (capitals and spaces aside)", () => {
    expect(installerTakes("usuario1@ejemplo.com", " USUARIO1@ejemplo.com")).toBe(true);
    expect(installerTakes("usuario1@ejemplo.com", "usuario1@ejemplo.co")).toBe(false);
  });
});
