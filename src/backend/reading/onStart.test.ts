// At start (RF-GE-07, ADR-0026 §2): the photos of readings abandoned more than 7 days ago are deleted, without
// notice; a photo read in the last 7 days stays. And a reading the server left halfway when it died is read again (ADR-0034 §5).
import { describe, expect, it, vi } from "vitest";
import { knownClock } from "@backend/app/sureClockFixtures";
import { idempotencyKeyHeader } from "@modules/request-guard/shared/protocol";
import { onStart } from "./onStart";
import { reader } from "./reader";
import { readerRoutes } from "./readerRoutes";
import { hashOf, testReading, webpPhoto } from "./testReading";

describe("onStart", () => {
  it("RF-GE-07 ADR-0026 §2: the photos abandoned more than 7 days ago are deleted; their record stays", async () => {
    const { read, db, filesDir, files, setNow } = await testReading();
    setNow("2026-12-16T15:00:00.000Z");
    await read(webpPhoto(1));
    setNow("2026-12-18T15:00:00.000Z");
    await read(webpPhoto(2));
    await knownClock(db, "2026-12-24T15:00:00.000Z");
    await onStart({ db, filesDir, clock: () => new Date("2026-12-24T15:00:00.000Z") });
    expect(files()).toEqual([`${hashOf(webpPhoto(2))}.webp`]);
    expect(await db.selectFrom("ai_reading").select("id").execute()).toHaveLength(2);
  });

  it("RF-GE-07, RNF-33: with the clock ahead none goes", async () => {
    const { read, db, filesDir, files } = await testReading();
    await knownClock(db, "2026-12-16T15:00:00.000Z");
    await read(webpPhoto(1));
    await onStart({ db, filesDir, clock: () => new Date("2027-02-01T15:00:00.000Z") });
    expect(files()).toHaveLength(1);
  });
});

it.each(Object.values(readerRoutes))(
  "RF-GE-09 ADR-0034 §5: %s left halfway when the server died: the same photo is read at once; a sale's key stays",
  async (route) => {
    const { request, db, filesDir, userId } = await testReading();
    const created_at = "2026-12-16T15:00:00.000Z";
    const sale = { user_id: userId, key: "venta", request: "POST /api/sell/charge", body: null, created_at };
    await db
      .insertInto("idempotency")
      .values({ ...sale, status: null })
      .execute();
    const send = async (): Promise<number> => {
      const headers = { "Content-Type": "image/webp", [idempotencyKeyHeader]: "foto" };
      const init = { method: "POST", body: webpPhoto(1), headers };
      return (await request(route.replace("POST ", ""), init)).status;
    };
    const halfway = vi.spyOn(reader, "read").mockReturnValueOnce(new Promise(() => undefined));
    void send();
    await vi.waitFor(() => expect(halfway).toHaveBeenCalled());
    expect(await send()).toBe(409);
    await onStart({ db, filesDir, clock: () => new Date(created_at) });
    expect(await send()).toBe(200);
    const kept = await db.selectFrom("idempotency").select("key").where("status", "is", null).execute();
    expect(kept).toEqual([{ key: "venta" }]);
    halfway.mockRestore();
  },
);
