// What the list, the viewer and «Versiones» read (RF-PN-01, RF-PN-07, ADR-0051 §4), on its own SQLite.
import { describe, expect, it } from "vitest";
import { addDiagram, bpmnTestDb, drawing, inWrite, refusal } from "./bpmnFixtures";
import { listDiagrams } from "./listDiagrams";
import { listVersions } from "./listVersions";
import { readDiagram } from "./readDiagram";
import { readVersion } from "./readVersion";
import { saveDiagramXml } from "./saveDiagramXml";

describe("the reads", () => {
  it("RF-PN-01: the list has every diagram by name, without its XML", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1", "Ventas");
    await addDiagram(db, "d2", "Árbol de pedidos");
    const listed = await listDiagrams(db);
    expect(listed.map(({ name }) => name)).toEqual(["Árbol de pedidos", "Ventas"]);
    expect(listed[0]).not.toHaveProperty("xml");
  });

  it("RF-PN-07: the versions, newest first, and one of them with its XML", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d1");
    const first = await readDiagram(db, "d1");
    for (const version of [1, 2])
      await inWrite(db, (write) => saveDiagramXml(write, { id: "d1", version, source: drawing(version) }), {
        userId: `user-${version}`,
      });
    expect((await listVersions(db, "d1")).map(({ version, savedBy }) => [version, savedBy])).toEqual([
      [2, "user-1"],
      [1, "user-ana"],
    ]);
    expect(await readVersion(db, { id: "d1", version: 1 })).toEqual({
      diagramId: "d1",
      version: 1,
      xml: first.xml,
      xmlBytes: first.xmlBytes,
      savedAt: first.updatedAt,
      savedBy: "user-ana",
    });
  });

  it("RF-PN-09: a diagram that is not there: 404 diagram_not_found", async () => {
    const db = await bpmnTestDb();
    expect(await refusal(readDiagram(db, "gone"))).toEqual({ status: 404, code: "diagram_not_found" });
    expect(await refusal(listVersions(db, "gone"))).toEqual({ status: 404, code: "diagram_not_found" });
    expect(await refusal(readVersion(db, { id: "gone", version: 1 }))).toEqual({
      status: 404,
      code: "diagram_not_found",
    });
  });
});
