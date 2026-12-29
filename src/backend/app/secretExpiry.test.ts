// RF-CF-27, ADR-0049 §3.7: the notices of a key that expires, to whoever holds secrets.manage: once from 30 days
// before, again from 7 and once past, each when the screen is first read in its stage.
import { describe, expect, it } from "vitest";
import type { PermissionId } from "@modules/access/shared/types";
import { noticesOf } from "./noticesOf";
import { saveSecretExpiry, secretExpiryOf } from "./secretExpiry";
import { testApp, type TestApp } from "./testApp";

const id = "githubIssuesToken";
const soon =
  "La clave de GitHub de los pedidos de lectores vence el 29/01/2027. Después no se pueden pedir lectores para planillas nuevas: renovala antes.";
const past =
  "La clave de GitHub de los pedidos de lectores venció el 29/01/2027: no se pueden pedir lectores para planillas nuevas. Hay que cargar una nueva.";

const told = async ({ db }: TestApp, at: string, held: PermissionId[] = ["secrets.manage"]) =>
  (await noticesOf(db, { permissions: new Set(held), now: new Date(at), places: ["secretsExpiry"] })).map(
    ({ text }) => text,
  );

// The screen read at an instant: how near the day is, and the notices shown.
const seen = async (app: TestApp, at: string) => {
  const expiry = await secretExpiryOf(app.db, id, new Date(at));
  return [expiry?.stage, await told(app, at)];
};

const expiringApp = async (): Promise<TestApp> => {
  const app = await testApp();
  await saveSecretExpiry(app.db, id, "2027-01-29T15:00:00.000Z");
  return app;
};

describe("the notices of a key that expires", () => {
  it("RF-CF-27: once from 30 days before, again from 7, and once past; each for noticeDays", async () => {
    const app = await expiringApp();
    expect(await seen(app, "2026-12-30T14:59:00.000Z")).toEqual(["far", []]);
    expect(await seen(app, "2026-12-30T15:00:00.000Z")).toEqual(["soon", [soon]]);
    expect(await seen(app, "2027-01-02T15:00:00.000Z")).toEqual(["soon", [soon]]);
    expect(await seen(app, "2027-01-06T15:00:00.000Z")).toEqual(["soon", []]);
    expect(await seen(app, "2027-01-22T15:00:00.000Z")).toEqual(["last", [soon]]);
    expect(await seen(app, "2027-01-29T14:59:59.000Z")).toEqual(["last", [soon]]);
    expect(await seen(app, "2027-01-29T15:00:00.000Z")).toEqual(["past", [past]]);
    expect(await seen(app, "2027-03-01T15:00:00.000Z")).toEqual(["past", []]);
  });

  it("RF-CF-27: only the notice of now shows; told the same day again, nothing changes; a new day takes it away", async () => {
    const app = await expiringApp();
    expect(await seen(app, "2027-01-20T15:00:00.000Z")).toEqual(["soon", [soon]]);
    expect(await seen(app, "2027-01-23T15:00:00.000Z")).toEqual(["last", [soon]]);
    expect(await seen(app, "2027-01-29T16:00:00.000Z")).toEqual(["past", [past]]);
    await saveSecretExpiry(app.db, id, "2027-01-29T15:00:00.000Z");
    expect(await seen(app, "2027-01-29T17:00:00.000Z")).toEqual(["past", [past]]);
    await saveSecretExpiry(app.db, id, "2028-01-29T15:00:00.000Z");
    expect(await seen(app, "2027-01-29T18:00:00.000Z")).toEqual(["far", []]);
  });

  it("RF-CF-27: only whoever holds secrets.manage gets them", async () => {
    const app = await expiringApp();
    await seen(app, "2027-01-23T15:00:00.000Z");
    expect(await told(app, "2027-01-23T15:00:00.000Z", [])).toEqual([]);
  });
});
