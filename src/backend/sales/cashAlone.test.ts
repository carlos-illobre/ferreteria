// RF-VE-13, RF-VE-09, RF-VE-05: after a cash register moved by itself: the count of one nobody counted, its «Deshacer», the change corrected,
// and the sales loaded from paper.
import { afterEach, describe, expect, it, vi } from "vitest";
import { monday, tuesday } from "@backend/app/cashAloneFixtures";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import { closedAlone, paperShop } from "./paperShopFixtures";

afterEach(() => vi.restoreAllMocks());

describe("sales loaded from paper (RF-VE-05)", () => {
  it("RF-VE-13: today's open today's when they are written, and close the one left open at the time of its own", async () => {
    const { day } = await closedAlone();
    expect((await day(tuesday)).opening).toMatchObject({ time: "09:00", isAutomatic: true });
    expect((await day(monday)).uncounted).toEqual({
      time: "10:00",
      closedWith: "sale",
      expected: 3000,
      late: null,
    });
  });

  it("RF-VE-13: an earlier day's neither open nor close anything, and do not move the time it closes at", async () => {
    const { at, act, note, day, open } = await paperShop();
    at(monday, "08:00");
    await act("open", { day: monday, time: "08:00", change: 0 });
    at(tuesday, "09:00");
    await note(monday, 3000);
    await note("2026-12-20", 3000);
    expect([(await day("2026-12-20")).opening, (await day(tuesday)).opening, await open()]).toEqual([
      null,
      null,
      [],
    ]);
    await note(tuesday, 500);
    expect((await day(monday)).uncounted).toEqual({
      time: "08:00",
      closedWith: "paper",
      expected: 3000,
      late: null,
    });
  });
});

describe("counting one that closed by itself (RF-VE-09)", () => {
  it("RF-VE-09: it is an ordinary close, with its difference, and its anomaly closes by itself", async () => {
    const { close, day, open, app } = await closedAlone();
    expect(await close(monday, 2500)).toMatchObject({
      ...{ time: "09:00", by: "user@example.com", late: null },
      differences: [{ paymentMethod: "cash", amount: -500 }],
    });
    expect((await day(monday)).uncounted).toBeNull();
    expect(await open()).toEqual(["cashAutoOpened 2026-12-21", "cashAutoOpened 2026-12-22"]);
    const shown = (await shownAnomalies(app)).find(({ title }) => title.startsWith("La caja se cerró sola"));
    expect(shown?.review?.comment).toBe("Se contó la plata y se cerró la caja el 22/12.");
    expect((await app.anomalies()).filter(({ type }) => type === "cashDifference")).toHaveLength(1);
  });

  it("RNF-08: «Deshacer» leaves it as it was, uncounted, with its anomaly open, and the next sale does not touch it", async () => {
    const { act, close, day, open, note } = await closedAlone();
    const before = await day(monday);
    await close(monday, 3000);
    await act("reopen", { day: monday });
    await note(tuesday, 500);
    expect(await day(monday)).toEqual(before);
    expect(await open()).toEqual([
      "cashAutoClosed 2026-12-21",
      "cashAutoOpened 2026-12-21",
      "cashAutoOpened 2026-12-22",
    ]);
  });

  it("RNF-08: one a person closed and opened again is left open, so the next day closes it by itself", async () => {
    const { at, act, close, day, note } = await paperShop();
    at(monday, "10:00");
    await note(monday, 3000);
    await close(monday, 3000);
    await act("reopen", { day: monday });
    at(tuesday, "09:00");
    await note(tuesday, 500);
    expect((await day(monday)).uncounted).toMatchObject({ time: "10:00", expected: 3000 });
  });
});

describe("the change of one that opened by itself (RF-VE-13)", () => {
  it("RF-AU-05: it is corrected, and who, before and after stay in Actividad", async () => {
    const { at, act, note, day, app } = await paperShop();
    at(monday, "10:00");
    await note(monday, 3000);
    const answer = await act("changeOpening", { day: monday, change: 12_000.5 });
    const opening = { time: "10:00", by: "user@example.com", change: 12_000.5, isAutomatic: true };
    expect(await answer.json()).toMatchObject({ opening, close: null, uncounted: null });
    expect((await day(monday)).opening).toEqual(opening);
    const entry = (await entriesOf(app.db)).at(-1) as AuditEntrySummary;
    expect(entry).toMatchObject({ changes: [{ fields: { change_cents: [0, 1_200_050] } }] });
    expect(phraseOf(entry)).toBe("Corrigió el cambio de la caja del 21/12");
  });

  it("RF-VE-13: «Abrir la caja» sent once a sale opened it corrects its change", async () => {
    const { at, act, note, day, app } = await paperShop();
    at(monday, "10:00");
    await note(monday, 3000);
    expect((await act("open", { day: monday, time: "09:55", change: 8000 })).status).toBe(200);
    expect((await day(monday)).opening).toMatchObject({ time: "10:00", change: 8000, isAutomatic: true });
    expect((await entriesOf(app.db)).at(-1)?.type).toBe("sales.cashChangeCorrected");
  });

  it("RF-VE-13: not one a person opened, one already counted, also after it closed by itself, or none", async () => {
    const { at, act, close } = await closedAlone();
    await close(tuesday, 500);
    await close(monday, 3000);
    at("2026-12-23", "08:00");
    await act("open", { day: "2026-12-23", time: "08:00", change: 1 });
    for (const day of [monday, tuesday, "2026-12-23", "2026-12-20"]) {
      const answer = await act("changeOpening", { day, change: 5 });
      expect([day, answer.status, ((await answer.json()) as { code: string }).code]).toEqual([
        ...[day, 409, "cash_change_fixed"],
      ]);
    }
  });
});
