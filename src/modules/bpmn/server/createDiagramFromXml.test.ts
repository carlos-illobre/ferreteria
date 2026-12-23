// Creating a diagram from a file (RF-PN-08 «Guardar el mío como copia», RF-PN-13, RF-PN-19), on its own SQLite.
import { describe, expect, it } from "vitest";
import { badFiles, goodFiles } from "../shared/fileFixtures";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import { readBpmn } from "../shared/readBpmn";
import { writeBpmn } from "../shared/writeBpmn";
import { addDiagram, bpmnTestDb, drawing, inWrite, refusal, storedRows } from "./bpmnFixtures";
import { createDiagramFromXml } from "./createDiagramFromXml";
import { listVersions } from "./listVersions";
import { readDiagram } from "./readDiagram";

const draft = { name: "Recepción (copia)", description: "" };

describe("createDiagramFromXml", () => {
  it("RF-PN-08: the copy starts at version 1 with the drawing received, and no empty version before it", async () => {
    const db = await bpmnTestDb();
    const source = drawing(3);
    expect(await inWrite(db, (write) => createDiagramFromXml(write, { id: "d1", draft, source }))).toEqual({
      id: "d1",
      version: 1,
      notices: [],
    });
    expect(await readDiagram(db, "d1")).toMatchObject({ ...draft, version: 1, xml: source, elements: 14 });
    expect(await listVersions(db, "d1")).toEqual([]);
  });

  it("RF-PN-19: what is stored is what writeBpmn writes, with the notices of the read", async () => {
    const db = await bpmnTestDb();
    const source = goodFiles["camunda-export.bpmn"] as string;
    const created = await inWrite(db, (write) => createDiagramFromXml(write, { id: "d1", draft, source }));
    expect(created.notices).toContainEqual({ code: "tasks_converted", count: 3 });
    const read = readBpmn(source, defaultBpmnLimits);
    if ("code" in read) throw new Error("camunda-export.bpmn should be read");
    expect((await readDiagram(db, "d1")).xml).toBe(writeBpmn(read.model, "Notas"));
  });

  it("RF-PN-19: a bad file is refused and nothing is stored", async () => {
    const db = await bpmnTestDb();
    const source = badFiles["doctype-external-entity.bpmn"] as string;
    const creating = inWrite(db, (write) => createDiagramFromXml(write, { id: "d1", draft, source }));
    expect(await refusal(creating)).toEqual({ status: 400, code: "doctype_not_allowed" });
    expect(await storedRows(db)).toEqual([[], []]);
  });

  it("RF-PN-13: a name already taken is refused like any creation: 409 diagram_name_taken", async () => {
    const db = await bpmnTestDb();
    await addDiagram(db, "d0", "RECEPCION (COPIA)");
    const creating = inWrite(db, (write) =>
      createDiagramFromXml(write, { id: "d1", draft, source: drawing(1) }),
    );
    expect(await refusal(creating)).toEqual({ status: 409, code: "diagram_name_taken" });
  });
});
