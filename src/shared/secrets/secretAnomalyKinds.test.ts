// RF-CF-27 ADR-0049 §3.1: the anomaly of a key about to expire, or expired: seen and reviewed only with secrets.manage, with its
// day and no field a value could go in.
import * as v from "valibot";
import { expect, it } from "vitest";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { secretAnomalyKinds } from "./secretAnomalyKinds";

const { keyExpiring } = secretAnomalyKinds;
const data = { secret: "githubIssuesToken", day: "2027-01-29", isPast: false } as const;

it("RF-CF-27: says whether it expires or did, and the day", () => {
  const name = "la clave de GitHub de los pedidos de lectores";
  expect(keyExpiring.text(data)).toBe(`Vence ${name}: 29/01/2027`);
  expect(keyExpiring.text({ ...data, isPast: true })).toBe(`Venció ${name}: 29/01/2027`);
});

it("RF-AN-04 ADR-0049 §3.1: only for whoever holds secrets.manage, exclusive, and never with a value", () => {
  expect([keyExpiring.seeWith, keyExpiring.reviewWith]).toEqual(["secrets.manage", "secrets.manage"]);
  expect(permissionCatalog.confirm.has("secrets.manage")).toBe(true);
  expect(v.safeParse(keyExpiring.data, { ...data, day: "token-inventado-1234" }).success).toBe(false);
  expect(v.parse(keyExpiring.data, { ...data, value: "token-inventado-1234" })).toEqual(data);
});
