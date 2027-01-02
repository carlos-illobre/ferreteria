// RNF-30, S11 SRV-1: whatever anyone who signs in may save without a permission has its cap by account and hour (captures, by day too), so
// nobody fills the disk: past it 429, nothing saved, and it is told in Anomalías as any flood.
import { describe, expect, it } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { allow } from "./access";
import { addSession } from "./eventsFixtures";
import { featureModules } from "./featureModules";
import { featureRoutes } from "./featureRoutes";
import { isRead } from "@modules/request-guard/server/isRead";
import { postJson } from "./postJson";
import { addPerson } from "./roleFixtures";
import { testApp, type TestApp } from "./testApp";

const { savesPerAccountHour, reportsPerAccountHour, auditEmptyPerHour } = securityLimits;
const { capturesPerAccountHour, capturesPerAccountDay } = securityLimits;

// Each save differs from the one before, as a script that wants to fill the disk would send it.
const preferences = (n: number): RequestInit =>
  postJson({ isMotionOn: n % 2 === 0, palette: "clay", colorMode: null });
const shortcuts = (n: number): RequestInit =>
  postJson({ choices: [{ action: "sell.charge", keys: n % 2 ? "Alt+K" : "Alt+J" }] });
const report = (n: number): RequestInit =>
  postJson({ kind: "idea", message: `Idea ${n}`, from: "Vender", fromPath: "/sell", shots: [] });
const capture = (n: number): RequestInit => ({
  method: "POST",
  body: new TextEncoder().encode(`RIFF${String(n).padStart(4, "0")}WEBPxxxx`),
  headers: { "Content-Type": "image/webp" },
});

const isOn = (n: number): RequestInit => postJson({ isOn: n % 2 === 0 });

type Save = readonly [path: string, perHour: number, of: (n: number) => RequestInit];
const captures: Save = ["/api/feedback/shot", capturesPerAccountHour, capture];
const saves: Save[] = [
  ["/api/settings/preferences", savesPerAccountHour, preferences],
  ["/api/settings/shortcuts", savesPerAccountHour, shortcuts],
  ["/api/settings/offline", savesPerAccountHour, isOn],
  ["/api/settings/chargeAsk", savesPerAccountHour, isOn],
  ["/api/feedback/send", reportsPerAccountHour, report],
  captures,
];

const saveTimes = async (app: TestApp, [path, , of]: Save, times: number): Promise<number[]> => {
  const statuses: number[] = [];
  for (let n = 0; n < times; n += 1) statuses.push((await app.request(path, of(n))).status);
  return statuses;
};

const floods = async ({ db }: TestApp): Promise<object[]> =>
  (await db.selectFrom("anomaly").select(["type", "user_id", "occurrences", "data"]).execute()).map(
    ({ data, ...row }) => ({ ...row, data: JSON.parse(String(data)) as unknown }),
  );

// What anyone may do and is not capped here, with why it cannot fill anything. A new one is capped, or added on purpose.
const others: Record<string, string> = {
  "POST /api/anomalies/screenError": "its own caps (RF-AN-07)",
  "POST /api/catalog/phoneScan": "saves nothing",
  "POST /api/catalog/scan": "saves nothing",
  "POST /api/feedback/comment": "capped: feedback/caps.test.ts",
  "POST /api/feedback/deleteComment": "capped: feedback/caps.test.ts",
  "POST /api/feedback/edit": "capped: feedback/caps.test.ts",
  "POST /api/feedback/editComment": "capped: feedback/caps.test.ts",
  "POST /api/feedback/seen": "one row for each report the person sees",
  "POST /api/login/confirm/cancelled": "a refusal: auditEmptyPerHour",
  "POST /api/login/confirm/code": "in memory: confirmCodesPerAccount",
  "POST /api/login/confirm/fingerprint": "fingerprintsPerAccount",
  "POST /api/login/confirm/options": "in memory, one per session",
  "POST /api/login/connect/code": "in memory: computerCodesPerNetwork",
  "POST /api/login/fingerprint/new": "in memory, one per account",
  "POST /api/login/fingerprint/save": "fingerprintsPerAccount",
  "POST /api/login/signOut": "ends the session: once",
  "POST /api/offline/close": "saves nothing; closes each of its own keys once",
  "POST /api/offline/send": "the module's own: offlineEntriesPerHour and offlineOpenReviews",
};

// Every app of this file shares the server's one count, so each case goes on to an hour of its own. Each sends hundreds
// of requests, which take their time on a loaded machine.
describe("what needs no permission and is saved", { timeout: 30_000 }, () => {
  it("S11 SRV-1: every action anyone may do has its cap here, or why it needs none", () => {
    const open = featureRoutes(featureModules.routes)
      .filter(({ method, first }) => !isRead(method) && first === allow.signedIn)
      .map(({ method, path }) => `${method} ${path}`);
    expect(open.sort()).toEqual([...saves.map(([path]) => `POST ${path}`), ...Object.keys(others)].sort());
  });

  it.each(saves)(
    "S11 SRV-1: %s: %i an hour of each account, then 429; the next hour again",
    async (...save) => {
      const [path, perHour, of] = save;
      const app = await testApp();
      expect(new Set(await saveTimes(app, save, perHour))).toEqual(new Set([200]));
      const refused = await app.request(path, of(perHour));
      expect([refused.status, await refused.json()]).toMatchObject([429, { code: "too_many_attempts" }]);
      await addPerson(app, { id: "usuario2" });
      const theirs = {
        ...of(0),
        headers: { ...of(0).headers, ...(await addSession(app, "computer", "usuario2")) },
      };
      expect((await app.request(path, theirs)).status).toBe(200);
      app.setNow(`2026-12-16T${16 + saves.findIndex(([one]) => one === path)}:00:00.000Z`);
      expect((await app.request(path, of(perHour))).status).toBe(200);
    },
  );

  it.each(saves)(
    "S11 SRV-1, S4 SRV-10: %s: whoever goes on is told in Anomalías, with what they asked for",
    async (...save) => {
      const [path, perHour] = save;
      const app = await testApp();
      await saveTimes(app, save, perHour + auditEmptyPerHour);
      expect(await floods(app)).toEqual([]);
      await saveTimes(app, save, 2);
      expect(await floods(app)).toEqual([
        {
          ...{ type: "auditFlood", user_id: app.userId, occurrences: 2 },
          data: { requests: [{ where: `POST ${path}`, times: 2 }] },
        },
      ]);
    },
  );

  it("S11 SRV-1: captures have a cap by day too, which what the hour refuses does not use up", async () => {
    const app = await testApp();
    const [path] = captures;
    const saved: number[] = [];
    for (const hour of [17, 18, 19]) {
      app.setNow(`2026-12-17T${hour}:00:00.000Z`);
      const statuses = await saveTimes(app, captures, capturesPerAccountHour + 5);
      saved.push(statuses.filter((status) => status === 200).length);
    }
    const twoHours = 2 * capturesPerAccountHour;
    expect(saved).toEqual([capturesPerAccountHour, capturesPerAccountHour, capturesPerAccountDay - twoHours]);
    app.setNow("2026-12-17T20:00:00.000Z");
    const refused = await app.request(path, capture(0));
    expect([refused.status, await refused.json()]).toMatchObject([429, { code: "too_many_attempts" }]);
    app.setNow("2026-12-18T15:00:00.000Z");
    expect((await app.request(path, capture(0))).status).toBe(200);
  });
});
