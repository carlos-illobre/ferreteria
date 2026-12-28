// Reading a document photo (CU-18; RF-GE-08, ADR-0034 §2–3 and §6, ADR-0026 §2): what it answers, what it
// records and keeps, the month's AI cap at 80 % and 100 %, and the abandoned photos deleted with a new one.
import type { Kysely } from "kysely";
import { afterEach, describe, expect, it, vi } from "vitest";
import { knownClock } from "@backend/app/sureClockFixtures";
import type { Database } from "@backend/db/schema";
import type { DocumentKind } from "@shared/reading/types";
import { inventedDocuments } from "./mocks/inventedDocuments";
import { reader } from "./reader";
import { hashOf, testReading, webpPhoto } from "./testReading";

// The test clock's business day is 2026-12-16; the cap starts at US$ 10 (10.000.000 millionths).
const spent = async (db: Kysely<Database>, costUsdE6: number, day = "2026-12-01"): Promise<void> => {
  await db
    .insertInto("ai_reading")
    .values({
      ...{ id: crypto.randomUUID(), kind: "invoice", file_hash: null, bytes: 1, duration_ms: 1 },
      ...{ cost_usd_e6: costUsdE6, is_corrected: 0, created_at: `${day}T15:00:00.000Z`, day },
    })
    .execute();
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("readPhoto", () => {
  it.each(["deliveryNote", "invoice", "notebook", "receipt"] satisfies DocumentKind[])(
    "CU-18 ADR-0034 §2–3: a %s photo answers what it says and is kept, with the record of the reading",
    async (kind) => {
      const { read, db, files } = await testReading();
      const photo = webpPhoto(1);
      const response = await read(photo, { kind });
      const answer = (await response.json()) as { readingId: string };
      expect(answer).toEqual({
        readingId: expect.any(String),
        document: inventedDocuments[kind],
        spend: "ok",
      });
      expect(await db.selectFrom("ai_reading").selectAll().execute()).toEqual([
        {
          ...{
            id: answer.readingId,
            kind,
            file_hash: hashOf(photo),
            bytes: 64,
            duration_ms: expect.any(Number),
          },
          ...{
            cost_usd_e6: 1000,
            is_corrected: 0,
            created_at: "2026-12-16T15:00:00.000Z",
            day: "2026-12-16",
          },
        },
      ]);
      expect(files()).toEqual([`${hashOf(photo)}.webp`]);
    },
  );

  it.each([
    [7_998_000, "ok"],
    [7_999_000, "near"],
    [9_998_000, "near"],
    [9_999_000, "over"],
  ] as const)(
    "RF-GE-08: with US$ %i millionths spent this month, after reading the spend is %s",
    async (before, spend) => {
      const { read, db } = await testReading();
      await spent(db, before);
      expect(await (await read(webpPhoto(1))).json()).toMatchObject({ spend });
    },
  );

  it("RF-GE-08 RNF-23: at 100 % of the cap the photo is not read: 409, nothing paid nor kept", async () => {
    const { read, db, files } = await testReading();
    await spent(db, 10_000_000);
    const reading = vi.spyOn(reader, "read");
    const response = await read(webpPhoto(1));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "ai_cap_reached" });
    expect(reading).not.toHaveBeenCalled();
    expect(files()).toEqual([]);
    expect(await db.selectFrom("ai_reading").select("id").execute()).toHaveLength(1);
  });

  it.each([
    ["a cap raised to US$ 20 leaves US$ 10 spent under 80 %", 200_000, 200],
    ["a cap of 0 reads no photo", 0, 409],
  ])("RF-CF-04 RNF-23: the cap is Administración's: %s", async (_, valueE4, status) => {
    const { read, db } = await testReading();
    await db
      .insertInto("param")
      .values({ id: "aiMax", value_e4: valueE4, updated_at: "2026-12-01" })
      .execute();
    await spent(db, 10_000_000);
    const response = await read(webpPhoto(1));
    expect(response.status).toBe(status);
  });

  it("RNF-23: the spending of last month does not count against this month's cap", async () => {
    const { read, db } = await testReading();
    await spent(db, 10_000_000, "2026-11-30");
    expect(await (await read(webpPhoto(1))).json()).toMatchObject({ spend: "ok" });
  });

  it("ADR-0043 §5: a photo that is not WebP is rejected (415) and nothing is paid", async () => {
    const { request, db } = await testReading();
    const response = await request("/api/probe/read/receipt", {
      method: "POST",
      body: new Uint8Array(64),
      headers: { "Content-Type": "image/webp" },
    });
    expect(response.status).toBe(415);
    expect(await db.selectFrom("ai_reading").select("id").execute()).toEqual([]);
  });

  it("RF-GE-07 ADR-0026 §2: a new photo deletes those left unconfirmed more than 7 days; their record stays", async () => {
    const { read, db, files, setNow } = await testReading();
    const [old, recent, next] = [webpPhoto(1), webpPhoto(2), webpPhoto(3)];
    setNow("2026-12-16T15:00:00.000Z");
    await read(old);
    setNow("2026-12-16T15:00:00.001Z");
    await read(recent);
    setNow("2026-12-23T15:00:00.001Z");
    await knownClock(db, "2026-12-23T15:00:00.001Z");
    // Signed in again that day.
    const until = "2026-12-30T15:00:00.000Z";
    await db.updateTable("session").set({ expires_at: until, unlocked_until: until }).execute();
    await read(next);
    expect(files().sort()).toEqual([`${hashOf(recent)}.webp`, `${hashOf(next)}.webp`].sort());
    const kept = await db.selectFrom("ai_reading").select("file_hash").orderBy("created_at").execute();
    expect(kept).toEqual([{ file_hash: null }, { file_hash: hashOf(recent) }, { file_hash: hashOf(next) }]);
  });
});
