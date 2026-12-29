// The key of a sign-in and what a device sends with it (CU-25, RF-SC-13, RF-SC-20, RF-SC-21; ADR-0060 §3 to §5).
import { describe, expect, it } from "vitest";
import { sealRaw } from "@modules/offline-queue/server/sealRawFixtures";
import { offlineDevice } from "@backend/app/offlineDeviceFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { signInOther } from "./otherPersonFixtures";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";

const undone = { kind: "undone", data: null };

describe("the key of a sign-in", () => {
  it("ADR-0060 §3: the same one while it lasts, never kept by the browser", async () => {
    const app = await seededApp();
    const first = await app.request("/api/offline/key");
    expect(first.headers.get("Cache-Control")).toContain("no-store");
    expect(await (await app.request("/api/offline/key")).json()).toEqual(await first.json());
  });

  it("RF-SC-20: nobody without a session has one", async () => {
    const app = await seededApp();
    expect((await app.request("/api/offline/key", { headers: { Cookie: "" } })).status).toBe(401);
  });
});

it("ADR-0060 §3: a session older than the refs signs in again: nothing names its sign-in", async () => {
  const app = await seededApp();
  await app.db.updateTable("session").set({ ref: null }).execute();
  const response = await app.request("/api/offline/key");
  expect([response.status, await response.json()]).toMatchObject([409, { code: "signin_too_old" }]);
});

describe("the sending", () => {
  it("ADR-0060 §4: is taken from any version of the application", async () => {
    const device = await offlineDevice(await seededApp());
    const answer = await device.send(device.seal(undone), { "X-Api-Version": "1" });
    expect(answer.result).toBe("recorded");
  });

  it("ADR-0060 §5: with a key it does not know, it stays on the device", async () => {
    const device = await offlineDevice(await seededApp());
    expect(await device.send({ ...device.seal(undone), keyId: "another" })).toEqual({
      result: "notNow",
      reason: "unknownKey",
    });
  });

  it("RF-SC-22: a body that is no entry is refused", async () => {
    const app = await seededApp();
    expect((await app.request("/api/offline/send", postJson({ sql: "drop" }))).status).toBe(400);
  });

  it("RF-SC-22: an operation of no known kind waits for a person, and says it cannot be read", async () => {
    const app = await seededApp();
    const device = await offlineDevice(app);
    expect((await device.send(device.seal({ kind: "roles" }))).result).toBe("review");
    const { subject } = await app.db.selectFrom("anomaly").select("subject").executeTakeFirstOrThrow();
    expect(subject).toBe("No se puede leer qué se vendió");
  });

  it("RF-AU-02: a sending alone is nobody's action", () => {
    const type = auditTypeCatalog.get("offline.sent");
    expect(type).toMatchObject({ isNeverRecorded: true });
    expect(type?.text({} as never)).toBe("Mandó lo que guardó el dispositivo");
  });
});

describe("the keys of earlier sign-ins", () => {
  const setUp = async () => {
    const app = await seededApp();
    const device = await offlineDevice(app);
    const close = (headers = {}) =>
      app.request("/api/offline/close", postJson({ keyIds: [device.key.id] }, headers));
    const missing = () => app.db.selectFrom("anomaly").select(["type", "data"]).execute();
    const signInAgain = () => app.db.updateTable("session").set({ ref: "later" }).execute();
    return { app, device, close, missing, signInAgain };
  };

  it("RF-SC-22, ADR-0060 §5: a place that never arrived opens an anomaly", async () => {
    const { device, close, missing, signInAgain } = await setUp();
    device.seal(undone);
    await device.send(device.seal(undone));
    await signInAgain();
    expect((await close()).status).toBe(200);
    expect(await missing()).toEqual([{ type: "offlineMissing", data: '{"missing":1}' }]);
  });

  it("with everything there, nothing; closed, they open nothing by themselves", async () => {
    const { device, close, missing, signInAgain } = await setUp();
    await device.send(device.seal(undone));
    await signInAgain();
    await close();
    expect(await missing()).toEqual([]);
    expect((await device.send(device.seal({ data: {} }))).result).toBe("review");
  });

  it("RF-SC-24, ADR-0060 §3: another person at that computer: what is missing opens it all the same, in the name of whoever made them, once", async () => {
    const { app, device, close, missing } = await setUp();
    device.seal(undone);
    await device.send(device.seal(undone));
    const other = await signInOther(app);
    expect(await (await close(other)).json()).toEqual({});
    await close(other);
    const found = await app.db.selectFrom("anomaly").select(["user_id", "data"]).execute();
    expect(found).toEqual([{ user_id: app.userId, data: '{"missing":1}' }]);
    // It is not theirs to close.
    const later = device.seal({ ...undone, id: crypto.randomUUID() });
    expect((await device.send(later)).result).toBe("recorded");
    expect(await missing()).toHaveLength(1);
  });

  it("ADR-0060 §5: a place made up very high never shows as a number of missing ones", async () => {
    const { app, device, close, missing, signInAgain } = await setUp();
    const far = { keyId: device.key.id, position: 900_000_000 };
    const time = "2026-12-16T15:00:00.000Z";
    const doneAt = { time, isSure: true, clock: time };
    const operation = { id: crypto.randomUUID(), version: 1, doneAt, ...undone };
    const entry = sealRaw(device.key.secret, far, JSON.stringify(operation));
    expect((await app.request("/api/offline/send", postJson(entry))).status).toBe(200);
    await signInAgain();
    await close();
    expect(await missing()).toEqual([{ type: "offlineMissing", data: '{"missing":null}' }]);
  });
});
