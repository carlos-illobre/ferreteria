// Deleting a diagram (RF-PN-08, RF-PN-09, ADR-0051 §4 «POST /delete», §5), on its own SQLite.
import { describe, expect, it } from "vitest";
import { addDiagram, bpmnTestDb, drawing, inWrite, refusal, storedRows } from "./bpmnFixtures";
import { deleteDiagram } from "./deleteDiagram";
import { listVersions } from "./listVersions";
import { saveDiagramXml } from "./saveDiagramXml";

// As the screen read it: addDiagram names it after its id, with no description.
const asRead = (name: string) => ({ name, description: "" });

const withVersions = async () => {
  const db = await bpmnTestDb();
  await addDiagram(db, "d1");
  await addDiagram(db, "d2");
  for (const [id, version] of [
    ["d1", 1],
    ["d1", 2],
    ["d2", 1],
  ] as const)
    await inWrite(db, (write) => saveDiagramXml(write, { id, version, source: drawing(version) }));
  return db;
};

describe("deleteDiagram", () => {
  it("RF-PN-09: deleting takes its versions with it, and says how many; the others stay", async () => {
    const db = await withVersions();
    expect(
      await inWrite(db, (write) => deleteDiagram(write, { id: "d1", version: 3, read: asRead("d1") })),
    ).toBe(2);
    expect(await db.selectFrom("bpmn_diagram").select("id").execute()).toEqual([{ id: "d2" }]);
    expect(await db.selectFrom("bpmn_diagram_version").select("diagram_id").execute()).toEqual([
      { diagram_id: "d2" },
    ]);
    expect(await refusal(listVersions(db, "d1"))).toEqual({ status: 404, code: "diagram_not_found" });
  });

  it("RF-PN-08: someone saved it since it was opened: 409 diagram_changed and nothing goes", async () => {
    const db = await withVersions();
    const before = await storedRows(db);
    const deleting = inWrite(db, (write) =>
      deleteDiagram(write, { id: "d1", version: 2, read: asRead("d1") }),
    );
    expect(await refusal(deleting)).toEqual({ status: 409, code: "diagram_changed" });
    expect(await storedRows(db)).toEqual(before);
  });

  it("RF-PN-09: a diagram that is not there: 404 diagram_not_found", async () => {
    const db = await withVersions();
    const deleting = inWrite(db, (write) =>
      deleteDiagram(write, { id: "gone", version: 1, read: asRead("gone") }),
    );
    expect(await refusal(deleting)).toEqual({ status: 404, code: "diagram_not_found" });
  });

  it("S6 SRV-6 RF-PN-08: renamed by someone else since it was read: 409 diagram_changed, and nothing is deleted", async () => {
    const db = await withVersions();
    const before = await storedRows(db);
    const deleting = inWrite(db, (write) =>
      deleteDiagram(write, { id: "d1", version: 3, read: { name: "Otro nombre", description: "" } }),
    );
    expect(await refusal(deleting)).toEqual({ status: 409, code: "diagram_changed" });
    expect(await storedRows(db)).toEqual(before);
  });
});
