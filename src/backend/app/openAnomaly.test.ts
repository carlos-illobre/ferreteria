// CU-03, RF-AN-01: registering an anomaly, once per key, without ever failing the operation.
import { describe, expect, it } from "vitest";
import { openAnomaly, type NewAnomaly } from "./openAnomaly";
import { testApp } from "./testApp";

const now = new Date("2026-12-16T15:00:00.000Z");
const lateOrder = (userId: string | null): NewAnomaly => ({
  type: "lateOrder",
  key: "order-1",
  subject: "P-0045",
  data: { supplier: "ERPA", expectedOn: "2026-12-14" },
  originId: "order-1",
  userId,
  now,
});

describe("openAnomaly", () => {
  it("CU-03 step 1: it records type, description, origin operation, date and user", async () => {
    const { db, userId } = await testApp();
    await openAnomaly(db, lateOrder(userId));
    expect(await db.selectFrom("anomaly").selectAll().execute()).toEqual([
      expect.objectContaining({
        type: "lateOrder",
        key: "lateOrder:order-1",
        subject: "P-0045",
        data: '{"supplier":"ERPA","expectedOn":"2026-12-14"}',
        origin_id: "order-1",
        user_id: userId,
        created_at: "2026-12-16T15:00:00.000Z",
        day: "2026-12-16",
        closed_at: null,
        reviewed_at: null,
      }),
    ]);
  });

  it("CU-03, RF-AN-01: detecting it again opens nothing new and does not fail", async () => {
    const { db } = await testApp();
    await openAnomaly(db, lateOrder(null));
    await openAnomaly(db, { ...lateOrder(null), subject: "again" });
    expect(await db.selectFrom("anomaly").select("subject").execute()).toEqual([{ subject: "P-0045" }]);
  });

  it("CU-03: the same key in two types is two anomalies", async () => {
    const { db } = await testApp();
    await openAnomaly(db, lateOrder(null));
    const data = { orderCode: "P-0045", productId: "product-1", ordered: 6, received: 5 };
    await openAnomaly(db, { ...lateOrder(null), type: "receivingDifference", data });
    expect(await db.selectFrom("anomaly").select("type").orderBy("type").execute()).toEqual([
      { type: "lateOrder" },
      { type: "receivingDifference" },
    ]);
  });
});
