// «Volver a esta versión» (RF-PN-07, RF-PN-08, ADR-0051 §4 «POST /restore»), on its own SQLite.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { addDiagram, bpmnTestDb, drawing, inWrite, refusal } from "./bpmnFixtures";
import { listVersions } from "./listVersions";
import { readDiagram } from "./readDiagram";
import { readVersion } from "./readVersion";
import { restoreVersion } from "./restoreVersion";
import { saveDiagramXml } from "./saveDiagramXml";
import type { BpmnTables } from "./tables";

const savedTwice = async (): Promise<Kysely<BpmnTables>> => {
  const db = await bpmnTestDb();
  await addDiagram(db, "d1");
  for (const version of [1, 2])
    await inWrite(db, (write) => saveDiagramXml(write, { id: "d1", version, source: drawing(version) }));
  return db;
};

const restore = (db: Kysely<BpmnTables>, version: number, from: number) =>
  inWrite(db, (write) => restoreVersion(write, { id: "d1", version, from }), { userId: "user-beto" });

describe("restoreVersion", () => {
  it("RF-PN-07: an earlier version is saved again as a new one, and the current one moves to the versions", async () => {
    const db = await savedTwice();
    const earlier = await readVersion(db, { id: "d1", version: 2 });
    expect(await restore(db, 3, 2)).toEqual({ id: "d1", version: 4, notices: [], versionsRemoved: 0 });
    expect(await readDiagram(db, "d1")).toMatchObject({
      version: 4,
      xml: earlier.xml,
      updatedBy: "user-beto",
    });
    expect((await listVersions(db, "d1")).map(({ version }) => version)).toEqual([3, 2, 1]);
  });

  it("RF-PN-08: from an old version of the diagram: 409 diagram_changed", async () => {
    const db = await savedTwice();
    expect(await refusal(restore(db, 2, 1))).toEqual({ status: 409, code: "diagram_changed" });
  });

  it("RF-PN-07: a version that is not kept: 404 diagram_not_found", async () => {
    const db = await savedTwice();
    expect(await refusal(restore(db, 3, 7))).toEqual({ status: 404, code: "diagram_not_found" });
  });
});
