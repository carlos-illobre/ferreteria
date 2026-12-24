// RF-AN-05, RF-AN-07: a screen-error report is kept as one anomaly per signature that counts, with nothing of who sent
// it and its message redacted again; past the session's limit per hour it is not kept and the account opens
// «reportFlood»; past the new signatures of the day it adds to «Other screen errors»; too big or outside the schema
// it is not kept. A flood of one account always leaves its trace (S5 SRV-4). It always answers { kept }.
import { describe, expect, it } from "vitest";
import { emptyDb, errorSetup, testSetup } from "./anomaliesFixtures";
import { report, reportsHost } from "./screenReportFixtures";

describe("receiveScreenError", () => {
  it("RF-AN-05: keeps the report with its screen as declared, redacted again and without who sent it", async () => {
    const { receive, rows } = await reportsHost();
    const frames = [{ file: "/assets/index-a1.js", fn: "of usuario1@ejemplo.com", line: 1, column: 200 }];
    const sent = { name: "Error 12345", message: 'Bad "Juan" 12345', frames };
    expect(await receive(report(sent))).toEqual({ kept: true });
    const [row] = await rows();
    expect(row).toMatchObject({ kind: "screenError", subject: "/product/:id", userId: null, originId: null });
    expect(row?.data).toEqual(
      report({
        name: "Error …",
        message: 'Bad "…" …',
        frames: [{ ...report().frames[0], fn: "of …" }],
      } as never),
    );
  });

  it("RF-AN-06: the same signature adds to the open one, with the latest frames", async () => {
    const { receive, rows, shown } = await reportsHost();
    await receive(report({ message: "Item 3 missing" }), "u1");
    await receive(report({ message: "Item 4 missing", version: "1.5.0" }), "u2");
    await receive(report({ screen: "/sell" }), "u3");
    expect((await shown()).map(({ subject, occurrences }) => [subject, occurrences])).toEqual([
      ["/sell", 1],
      ["/product/:id", 2],
    ]);
    const stored = await rows();
    expect(stored[1]?.data).toMatchObject({ version: "1.5.0" });
  });

  it("S5 SRV-7: another report never changes the frames of the first one of its version", async () => {
    const { db, receive, rows } = await reportsHost();
    const forged = { frames: [{ file: "/fake.js", fn: "fake", line: 1, column: 1 }] };
    await receive(report());
    await receive(report(forged), "u2");
    const data = async () => (await rows())[0]?.data;
    expect(await data()).toEqual(report());
    await receive(report({ ...forged, version: "1.5.0" }), "u2");
    expect(await data()).toEqual(report({ ...forged, version: "1.5.0" }));
    await db.updateTable("anomaly").set({ data: null }).execute();
    await receive(report(), "u3");
    expect(await data()).toEqual(report());
  });

  it("S5 SRV-7: a long number in a file's name is hidden", async () => {
    const { receive, rows } = await reportsHost();
    await receive(report({ frames: [{ file: "/juan/5491155551234.js", fn: "f", line: 1, column: 1 }] }));
    const [row] = await rows();
    expect(row?.data).toMatchObject({ frames: [{ file: "/juan/….js" }] });
  });

  it.each([
    [
      "bigger than the limit",
      report({ message: "x".repeat(300), frames: Array(3).fill(report().frames[0]) }),
    ],
    ["a text over its bound", report({ name: "x".repeat(61) })],
    [
      "more than 10 frames",
      report({ frames: Array(11).fill({ file: "/a.js", fn: "f", line: 1, column: 1 }) }),
    ],
    ["an extra field", { ...report(), email: "usuario1@ejemplo.com" }],
    ["a screen with an id", report({ screen: "/product/4567" })],
    ["a screen with its query", report({ screen: "/customers?name=juan" })],
    ["a file that is no path", report({ frames: [{ file: "Juan Pérez", fn: "f", line: 1, column: 1 }] })],
    [
      "S5 SRV-7: a file that is no script",
      report({ frames: [{ file: "/juan@x.com", fn: "f", line: 1, column: 1 }] }),
    ],
    ["S5 SRV-7: a version with free text", report({ version: "Juan juan@x.com" })],
    ["another cause", { ...report(), cause: "timeout" }],
    ["not a report", "boom"],
    ["nothing", undefined],
  ])("RF-AN-07: %s is not kept", async (_, sent) => {
    const { receive, shown } = await reportsHost();
    expect(await receive(sent)).toEqual({ kept: false });
    expect(await shown()).toEqual([]);
  });

  it("RF-AN-07: without the generic kinds or the table it keeps nothing and still answers", async () => {
    const { receive, shown } = await reportsHost();
    expect(await receive(report(), "u1", { setup: testSetup() })).toEqual({ kept: false });
    const setup = { ...testSetup(), limits: errorSetup().limits };
    for (const time of ["10:01", "10:02", "10:03", "10:04", "10:05"])
      await receive(report(), "u1", { time, setup });
    expect(await shown()).toEqual([]);
    const empty = await reportsHost(emptyDb());
    expect(await empty.receive(report(), "u7")).toEqual({ kept: false });
  });
});
