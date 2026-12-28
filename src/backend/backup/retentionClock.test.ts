// RF-CF-10, RNF-33 (CLK-5): what the retention takes out when the server's clock jumped: those dated ahead first, then the
// oldest, never the most recent; and an annual only by a date that has surely come.
import { describe, expect, it } from "vitest";
import { backupSettingValues } from "@shared/backup/backupSettingValue";
import { surplusOf, type KeptCopy } from "./retention";

const production = backupSettingValues({}, "produccion");

describe("the retention, with a clock that jumps (RNF-33)", () => {
  const settings = { ...production, backupKeepDaily: 3 };
  const daily = (id: string, startedAt: string): KeptCopy => ({
    ...{ id, kind: "diaria", startedAt, keepCount: 3, keepUntil: null },
  });
  const real = [11, 12, 13].map((day) => daily(`dec${day}`, `2026-12-${day}T20:00:00.000Z`));
  const goneAt = (now: string, copies: KeptCopy[]): string[] =>
    surplusOf(copies, { settings, now, sure: now, lastId: "new" }).map(({ id }) => id);

  it("back from ahead: the copies dated ahead go first", () => {
    const ahead = [13, 14].map((day) => daily(`ahead${day}`, `2027-12-${day}T20:00:00.000Z`));
    const made = daily("new", "2026-12-14T20:00:00.000Z");
    expect(goneAt("2026-12-14T20:01:00.000Z", [...real.slice(1), ...ahead, made]).sort()).toEqual([
      "ahead13",
      "ahead14",
    ]);
  });

  it("a clock gone a month back: the oldest goes, never the most recent", () => {
    const made = daily("new", "2026-11-14T20:00:00.000Z");
    expect(goneAt("2026-11-14T20:01:00.000Z", [...real, made])).toEqual(["dec11"]);
  });

  it("corrected two minutes back right after a copy: the oldest goes, never the most recent", () => {
    const made = daily("new", "2026-12-13T19:59:00.000Z");
    expect(goneAt("2026-12-13T19:59:30.000Z", [...real, made])).toEqual(["dec11"]);
  });

  it("an annual goes only by a date that has surely come", () => {
    const annual = {
      ...daily("annual", "2027-03-01T23:15:00.000Z"),
      ...{ kind: "anual" as const, keepCount: null, keepUntil: "2037-03-01T23:15:00.000Z" },
    };
    const gone = (sure: string | null): number =>
      surplusOf([annual], { settings, now: "2040-01-01T00:00:00.000Z", sure, lastId: "new" }).length;
    expect([gone(null), gone("2037-03-01T23:14:00.000Z"), gone("2037-03-01T23:15:00.000Z")]).toEqual([
      0, 0, 1,
    ]);
  });
});
