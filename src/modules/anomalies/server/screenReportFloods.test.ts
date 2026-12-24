// RF-AN-07, S5 SRV-4: past the account's reports an hour, its new errors of a day or everyone's, a report is not kept or
// adds to «Other screen errors»; the account opens «reportFlood», so a flood always leaves its trace.
import { describe, expect, it } from "vitest";
import { errorSetup } from "./anomaliesFixtures";
import { report, reportsHost } from "./screenReportFixtures";

describe("floods of screen errors", () => {
  it("RF-AN-07: past the account's limit per hour it is not kept and the account opens reportFlood", async () => {
    const { receive, shown } = await reportsHost();
    const answers = [];
    for (const time of ["10:00", "10:10", "10:20", "10:30", "10:35", "10:40"])
      answers.push(await receive(report(), "u1", { time }));
    answers.push(
      await receive(report(), "u2", { time: "10:40" }),
      await receive(report(), "u1", { time: "11:00" }),
    );
    expect(answers.map(({ kept }) => kept)).toEqual([true, true, true, true, false, false, true, true]);
    expect(await shown()).toEqual([
      { kind: "reportFlood", subject: "u1", userId: "u1", occurrences: 2 },
      { kind: "screenError", subject: "/product/:id", userId: null, occurrences: 6 },
    ]);
  });

  it("RF-AN-07: a flood of refused reports stops being written past the limit an hour of the account", async () => {
    const { receive, shown } = await reportsHost();
    for (let index = 0; index < 50; index++) await receive(report(), "u1");
    expect((await shown()).map(({ kind, occurrences }) => [kind, occurrences])).toEqual(
      expect.arrayContaining([
        ["reportFlood", 30],
        ["screenError", 4],
      ]),
    );
  });

  it("S5 SRV-4: past an account's new ones of a day, they add to «Other» and the account shows; the others' still open", async () => {
    const { receive, shown } = await reportsHost();
    for (const screen of ["/a", "/b", "/c", "/a"]) await receive(report({ screen }), "u1");
    expect(await receive(report({ screen: "/real" }), "u2")).toEqual({ kept: true });
    expect((await shown()).map(({ subject, userId, occurrences }) => [subject, userId, occurrences])).toEqual(
      expect.arrayContaining([
        ["/real", null, 1],
        ["other", null, 1],
        ["u1", "u1", 1],
        ["/b", null, 1],
        ["/a", null, 2],
      ]),
    );
  });

  it("RF-AN-07: past everyone's new ones of a day, the rest add to «Other», which keeps the last; the next day, new ones", async () => {
    const { receive, rows } = await reportsHost();
    for (const [index, screen] of ["/a", "/b", "/c", "/d", "/e", "/f"].entries())
      await receive(report({ screen }), `u${Math.floor(index / 2)}`);
    await receive(report({ screen: "/g" }), "u9", { setup: { ...errorSetup(), dayOf: () => "2026-12-23" } });
    const stored = await rows();
    expect(stored.map(({ subject, occurrences }) => [subject, occurrences]).sort()).toEqual([
      ...["/a", "/b", "/c", "/d", "/g"].map((screen) => [screen, 1]),
      ["other", 2],
    ]);
    expect(stored.find(({ subject }) => subject === "other")?.data).toMatchObject({ screen: "/f" });
  });
});
