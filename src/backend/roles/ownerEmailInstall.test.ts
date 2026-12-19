// DEP-8, S1f (RF-US-21, ADR-0047 §6): the installer takes as the first email (deploy/app-setup.sh) exactly what the
// app takes (userEmailSchema), so the account that gets the fixed roles can always sign in; it asks twice, and gives
// the same fixed roles the app declares.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { accessSetup } from "@backend/app/access";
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

describe("the first email at install", () => {
  it.each(addresses)("DEP-8: the installer and the app agree on %j", (email) => {
    expect(installerTakes(email)).toBe(appTakes(email));
  });

  it("S1f: the two copies must be the same email (capitals and spaces aside)", () => {
    expect(installerTakes("usuario1@ejemplo.com", " USUARIO1@ejemplo.com")).toBe(true);
    expect(installerTakes("usuario1@ejemplo.com", "usuario1@ejemplo.co")).toBe(false);
  });

  it("RF-US-21: the install gives the first email the same fixed roles the app declares", () => {
    const script = readFileSync("deploy/app-setup.sh", "utf8");
    const named = /role\.id in \(([^)]*)\)/.exec(script)?.[1];
    expect(named?.split(",").map((id) => id.trim().replaceAll("'", ""))).toEqual(
      accessSetup.fixedRoles.map(({ id }) => id),
    );
  });
});
