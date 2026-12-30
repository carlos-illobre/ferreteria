// RF-CF-27, ADR-0049 §3.7: the anomaly of a key that expires: one from 30 days before, another from 7 and another once past, each
// once and closing the one before, only for whoever holds secrets.manage; a new key closes it.
import { describe, expect, it } from "vitest";
import { closeAnomaly } from "./closeAnomaly";
import { saveSecretExpiry, openSecretExpiring } from "./secretExpiry";
import { shownAnomalies } from "./shownAnomalies";
import { testApp, type TestApp } from "./testApp";

const id = "githubIssuesToken";
const at = "2027-01-29T15:00:00.000Z";

const opened = ({ db }: TestApp) =>
  db
    .selectFrom("anomaly")
    .select(["key", "closed_at as closedAt"])
    .where("type", "=", "keyExpiring")
    .orderBy("created_at")
    .execute();
// The stage of the open ones, once looked at that instant.
const openOn = async (app: TestApp, now: string): Promise<(string | undefined)[]> => {
  await openSecretExpiring(app.db, id, new Date(now));
  const open = (await opened(app)).filter(({ closedAt }) => closedAt === null);
  return open.map(({ key }) => key.split(":").at(-1));
};

const expiringApp = async (): Promise<TestApp> => {
  const app = await testApp();
  await saveSecretExpiry(app.db, { id, expiresAt: at, now: new Date("2026-12-16T15:00:00.000Z") });
  return app;
};

describe("the anomaly of a key that expires", () => {
  it("RF-CF-27: from 30 days before, again from 7, and once past, one open at a time", async () => {
    const app = await expiringApp();
    expect(await openOn(app, "2026-12-30T14:59:00.000Z")).toEqual([]);
    expect(await openOn(app, "2026-12-30T15:00:00.000Z")).toEqual(["soon"]);
    expect(await openOn(app, "2027-01-21T15:00:00.000Z")).toEqual(["soon"]);
    expect(await openOn(app, "2027-01-22T15:00:00.000Z")).toEqual(["last"]);
    expect(await openOn(app, at)).toEqual(["past"]);
    expect(await openOn(app, "2027-03-01T15:00:00.000Z")).toEqual(["past"]);
    expect(await opened(app)).toHaveLength(3);
  });

  it("RF-CF-27: reviewed, it does not come back in its stage, but the next one does", async () => {
    const app = await expiringApp();
    await openOn(app, "2026-12-31T15:00:00.000Z");
    await app.db.updateTable("anomaly").set({ reviewed_at: "2026-12-31T16:00:00.000Z" }).execute();
    await openOn(app, "2027-01-02T15:00:00.000Z");
    expect(await opened(app)).toHaveLength(1);
    expect(await openOn(app, "2027-01-23T15:00:00.000Z")).toEqual(["last"]);
  });

  it("RF-CF-27: another key closes it, also one a restored database brought without its day; one already near opens its own", async () => {
    const app = await expiringApp();
    const now = new Date("2027-01-23T15:00:00.000Z");
    await openSecretExpiring(app.db, id, now);
    await app.db.deleteFrom("secret_expiry").execute();
    await saveSecretExpiry(app.db, { id, expiresAt: "2028-01-29T15:00:00.000Z", now });
    expect(await openOn(app, "2027-01-23T16:00:00.000Z")).toEqual([]);
    await saveSecretExpiry(app.db, { id, expiresAt: "2027-02-01T15:00:00.000Z", now });
    expect(await openOn(app, "2027-01-23T16:00:00.000Z")).toEqual(["soon"]);
    await saveSecretExpiry(app.db, { id, expiresAt: null, now });
    expect(await openOn(app, "2027-01-23T16:00:00.000Z")).toEqual([]);
  });

  it("RF-CF-27: the same key deleted and loaded again opens its anomaly again; told its day again, it does not", async () => {
    const app = await expiringApp();
    const now = new Date("2027-01-23T15:00:00.000Z");
    await openSecretExpiring(app.db, id, now);
    await saveSecretExpiry(app.db, { id, expiresAt: at, now });
    expect(await opened(app)).toHaveLength(1);
    await saveSecretExpiry(app.db, { id, expiresAt: null, now });
    await saveSecretExpiry(app.db, { id, expiresAt: at, now });
    expect((await opened(app)).map(({ closedAt }) => closedAt === null)).toEqual([false, true]);
  });

  it("RF-AN-01 RF-AN-04: as Anomalías shows it, for whoever holds secrets.manage", async () => {
    const app = await expiringApp();
    await openOn(app, "2026-12-31T15:00:00.000Z");
    const name = "La clave de GitHub de los pedidos de lectores";
    expect((await shownAnomalies(app))[0]).toMatchObject({
      ...{ kind: "security", title: "Clave por vencer", what: `${name} · vence el 29/01/2027` },
      ...{ alt: "Cómo renovarla", origin: "/secrets?renew", reviewMode: "confirm" },
      detail: {
        note: "Cuando venza, no se pueden pedir lectores para planillas nuevas. Renovala antes de ese día. Los pasos están en «Cómo renovarla».",
      },
    });
    await openOn(app, at);
    expect((await shownAnomalies(app))[0]).toMatchObject({
      ...{ title: "Clave vencida", what: `${name} · venció el 29/01/2027` },
      detail: {
        note: "Venció: no se pueden pedir lectores para planillas nuevas. Hay que cargar una nueva. Los pasos están en «Cómo renovarla».",
      },
    });
    const [last] = (await opened(app)).slice(-1);
    await closeAnomaly(app.db, {
      ...{ type: "keyExpiring", key: String(last?.key).slice("keyExpiring:".length) },
      now: new Date(at),
    });
    await app.db.deleteFrom("user_role").execute();
    expect(await shownAnomalies(app).catch(() => [])).toEqual([]);
  });
});
