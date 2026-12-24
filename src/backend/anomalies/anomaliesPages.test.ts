// S5 SRV-10 (CU-03, RF-AN-01, RF-AN-04): GET /api/anomalies/anomalies against the real server brings the list in pages
// of 50, open ones first; the chips' counts and how many the filters leave are over the whole set, not the page; it
// narrows by chip, by day and without the reviewed ones; a page or a filter the screen never sends is refused.
import { describe, expect, it } from "vitest";
import { seededApp } from "@backend/app/seededApp";
import type { AnomaliesData } from "@shared/anomalies/types";
import { addStoredAnomaly } from "./anomaliesFixtures";

type App = Awaited<ReturnType<typeof seededApp>>;

const cash = { day: "2026-12-16", expectedCents: 100000, countedCents: 98000 };

const listed = async (app: App, query = ""): Promise<AnomaliesData> =>
  (await (await app.request(`/api/anomalies/anomalies${query}`)).json()) as AnomaliesData;

// 55 cash differences a minute apart (the newest at 13:54 of the 16th) and one late order on the 10th.
const withMany = async (): Promise<App> => {
  const app = await seededApp();
  for (let at = 0; at < 55; at++)
    await addStoredAnomaly(app, {
      type: "cashDifference",
      subject: `Caja ${at}`,
      data: cash,
      at: new Date(Date.UTC(2026, 11, 16, 13, at)).toISOString(),
    });
  await addStoredAnomaly(app, {
    type: "lateOrder",
    subject: "P-0045",
    data: null,
    at: "2026-12-10T13:00:00.000Z",
  });
  return app;
};

describe("the list in pages (S5 SRV-10)", () => {
  it("S5 SRV-10: 50 at a time, then the rest; the chips and the total count the whole set", async () => {
    const app = await withMany();
    const first = await listed(app);
    // Newest first: «Caja 54» (13:54) down to «Caja 5»; the next page goes on from there.
    expect([first.anomalies.map(({ what }) => what), first.total, first.open]).toEqual([
      Array.from({ length: 50 }, (_, at) => `Caja ${54 - at}`),
      56,
      { cash: 55, order: 1 },
    ]);
    const rest = await listed(app, `?after=${first.next ?? ""}`);
    expect([rest.anomalies.map(({ what }) => what), rest.next]).toEqual([
      ["Caja 4", "Caja 3", "Caja 2", "Caja 1", "Caja 0", "P-0045"],
      undefined,
    ]);
  });

  it("S5 SRV-10: by chip and from some days back, over the whole set; the chips stay counted over everything", async () => {
    const app = await withMany();
    const orders = await listed(app, "?kind=order");
    expect([orders.anomalies.map(({ what }) => what), orders.total, orders.open]).toEqual([
      ["P-0045"],
      1,
      { cash: 55, order: 1 },
    ]);
    // The server's day is the 16th: since yesterday leaves the 10th out.
    const recent = await listed(app, "?since=1");
    expect([recent.total, recent.anomalies.some(({ what }) => what === "P-0045")]).toEqual([55, false]);
  });

  it("S5 SRV-10: without the reviewed ones, only the open ones; reviewed, one leaves the chips", async () => {
    const app = await withMany();
    const [newest] = (await listed(app)).anomalies;
    await app.request("/api/anomalies/resolve", {
      method: "POST",
      body: JSON.stringify({ id: newest?.id, way: "main", comment: "Visto" }),
      headers: { "Content-Type": "application/json" },
    });
    const open = await listed(app, "?done=0");
    expect([open.total, open.open, open.anomalies.some(({ review }) => review)]).toEqual([
      55,
      { cash: 54, order: 1 },
      false,
    ]);
    expect((await listed(app)).total).toBe(56);
  });

  it("S5 SRV-10: a page or a filter the screen never sends answers 400 invalid_query", async () => {
    const app = await seededApp();
    for (const query of [
      "?after=nada",
      `?after=${Buffer.from("{}").toString("base64url")}`,
      "?kind=otro",
      "?since=30",
    ]) {
      const response = await app.request(`/api/anomalies/anomalies${query}`);
      expect([response.status, ((await response.json()) as { code: string }).code]).toEqual([
        400,
        "invalid_query",
      ]);
    }
  });
});
