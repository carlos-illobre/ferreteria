// Who sees which notice (ADR-0056 §2 and §7, ADR-0047 §9): only whoever holds the permission of its kind, only of
// the places asked for, until it is `days` old, newest first; unknown kinds and parameters out of shape are skipped.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { addNotice } from "./addNotice";
import { listNotices } from "./listNotices";
import type { testKinds } from "./noticesFixtures";
import { noticesTestDb, storeRow, testSetup, viewer } from "./noticesFixtures";
import type { NoticesTables } from "./tables";

const now = new Date("2026-12-22T12:00:00.000Z");
const hoursAgo = (hours: number): Date => new Date(now.getTime() - hours * 3_600_000);

const withBoth = async () => {
  const db = await noticesTestDb();
  const setup = testSetup();
  await addNotice(db, setup, { kind: "noteShared", params: { title: "Prices" }, now: hoursAgo(2) });
  await addNotice(db, setup, { kind: "backupDone", params: { files: 12 }, now: hoursAgo(1) });
  return { db, setup };
};

const textsOf = async (
  db: Kysely<NoticesTables>,
  reading: Parameters<typeof listNotices<typeof testKinds>>[2],
) => (await listNotices(db, testSetup(), reading)).map(({ text }) => text);

describe("listNotices: permission and place", () => {
  it.each([
    ["notes.view", ["The note «Prices» was shared."]],
    ["backups.manage", ["The backup copied 12 files."]],
    ["notes.edit", []],
  ])("ADR-0047 §9: whoever holds %s sees %j", async (permission, texts) => {
    const { db } = await withBoth();
    expect(await textsOf(db, { viewer: viewer(permission), now, days: 7 })).toEqual(texts);
  });

  it("ADR-0056 §2: with places, only the notices of those places", async () => {
    const { db } = await withBoth();
    const both = viewer("notes.view", "backups.manage");
    expect(await textsOf(db, { viewer: both, now, days: 7, places: ["settings"] })).toEqual([
      "The backup copied 12 files.",
    ]);
  });

  it("ADR-0056 §2: sends id, kind, place, text and when it was left, newest first", async () => {
    const { db, setup } = await withBoth();
    const both = viewer("notes.view", "backups.manage");
    expect(await listNotices(db, setup, { viewer: both, now, days: 7 })).toEqual([
      {
        id: "n002",
        kind: "backupDone",
        place: "settings",
        text: "The backup copied 12 files.",
        createdAt: hoursAgo(1).toISOString(),
      },
      {
        id: "n001",
        kind: "noteShared",
        place: "notes",
        text: "The note «Prices» was shared.",
        createdAt: hoursAgo(2).toISOString(),
      },
    ]);
  });

  it("ADR-0056 §2: two notices left at the same instant read the last one first", async () => {
    const db = await noticesTestDb();
    const setup = testSetup();
    await addNotice(db, setup, { kind: "noteShared", params: { title: "First" }, now });
    await addNotice(db, setup, { kind: "noteShared", params: { title: "Second" }, now });
    expect(await textsOf(db, { viewer: viewer("notes.view"), now, days: 7 })).toEqual([
      "The note «Second» was shared.",
      "The note «First» was shared.",
    ]);
  });

  it("ADR-0056 §2: without a visible kind it does not read the table", async () => {
    const untouched = {} as Kysely<NoticesTables>;
    await expect(listNotices(untouched, testSetup(), { viewer: viewer(), now, days: 7 })).resolves.toEqual(
      [],
    );
    const elsewhere = { viewer: viewer("notes.view"), now, days: 7, places: ["settings" as const] };
    await expect(listNotices(untouched, testSetup(), elsewhere)).resolves.toEqual([]);
  });
});

describe("listNotices: days", () => {
  it.each([
    [7, 7 * 24 - 1, true],
    [7, 7 * 24, false],
    [1, 23, true],
    [1, 25, false],
  ])("ADR-0047 §9: with %s days, a notice %s hours old shows: %s", async (days, hours, shows) => {
    const db = await noticesTestDb();
    await addNotice(db, testSetup(), { kind: "noteShared", params: { title: "Old" }, now: hoursAgo(hours) });
    const texts = await textsOf(db, { viewer: viewer("notes.view"), now, days });
    expect(texts.length).toBe(shows ? 1 : 0);
  });
});

describe("listNotices: rows that do not fit", () => {
  it.each([
    ["of a kind the host no longer has", "noteDeleted", '{"title":"Prices"}'],
    ["with parameters out of shape", "noteShared", '{"title":12}'],
    ["with parameters that are not JSON", "noteShared", "{title"],
  ])("ADR-0056 §2: a row %s is skipped", async (_, kind, params) => {
    const db = await noticesTestDb();
    await storeRow(db, { id: "n900", kind, params, created_at: hoursAgo(1).toISOString() });
    await addNotice(db, testSetup(), { kind: "noteShared", params: { title: "Prices" }, now: hoursAgo(2) });
    expect(await textsOf(db, { viewer: viewer("notes.view"), now, days: 7 })).toEqual([
      "The note «Prices» was shared.",
    ]);
  });
});
