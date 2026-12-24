// What Procesos leaves in the audit (CU-22 RF-PN-14, ADR-0051 §8): each action with its type and the diagram by its
// name, the diagram before and after without its XML, the versions a save removed counted; «Guardar el mío como
// copia» is a creation, and a save someone else got to first is rejected.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";
import { toE4 } from "@shared/units/toE4";
import { createDiagramNamed, drawing, saveXml } from "./processesFixtures";

const keepVersions = async (app: TestApp, value: number): Promise<void> => {
  await app.db
    .insertInto("param")
    .values({ id: "diagramVersions", value_e4: toE4(value), updated_at: "2026-12-16T15:00:00.000Z" })
    .execute();
};

describe("Procesos in the audit", () => {
  it("RF-PN-14: a creation and a save, the diagram before and after without the XML", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await saveXml(app, { id, version: 1 }, { body: drawing(2) });
    const [created, saved] = await entriesOf(app.db);
    expect(created).toMatchObject({
      type: "processes.created",
      group: "Procesos",
      changes: [
        {
          table: "bpmn_diagram",
          key: { id },
          kind: "insert",
          fields: {
            id: [null, id],
            name: [null, "Venta"],
            description: [null, ""],
            version: [null, 1],
            elements: [null, 1],
          },
        },
      ],
      targets: [{ kind: "diagram", id, name: "Venta" }],
    });
    expect(phraseOf(created as never)).toBe("Creó el diagrama Venta");
    expect(saved).toMatchObject({
      type: "processes.saved",
      counts: { versionsRemoved: 0 },
      changes: [{ table: "bpmn_diagram", kind: "update", fields: { version: [1, 2], elements: [1, 12] } }],
    });
    const fields = saved?.changes.flatMap((change) => Object.keys(change.fields)) ?? [];
    expect(fields.sort()).toEqual(["elements", "version", "xml_bytes", "xml_sha256"]);
    expect(phraseOf(saved as never)).toBe("Guardó el diagrama Venta");
  });

  it("RF-PN-14: a save counts the versions it removed", async () => {
    const app = await testApp();
    await keepVersions(app, 1);
    const { id } = await createDiagramNamed(app, "Venta");
    await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    await saveXml(app, { id, version: 2 }, { body: drawing(2) });
    expect((await entriesOf(app.db)).at(-1)).toMatchObject({ counts: { versionsRemoved: 1 } });
  });

  it("RF-PN-08, RF-PN-14: «Guardar el mío como copia» is a creation of the copy", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await saveXml(app, { copyOf: id }, { body: drawing(1) });
    const copy = (await entriesOf(app.db)).at(-1);
    expect(copy).toMatchObject({
      type: "processes.created",
      changes: [{ table: "bpmn_diagram", kind: "insert", fields: { name: [null, "Venta (copia)"] } }],
    });
    expect(phraseOf(copy as never)).toBe("Creó el diagrama Venta (copia)");
  });

  it("RF-PN-14: renamed, set back and deleted, each with its type and phrase", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    await app.request(
      "/api/processes/rename",
      postJson({ id, version: 2, name: "Caja", description: "", read: { name: "Venta", description: "" } }),
    );
    await app.request("/api/processes/restore", postJson({ id, version: 2, from: 1 }));
    await app.request(
      "/api/processes/delete",
      postJson({ id, version: 3, read: { name: "Caja", description: "" } }),
    );
    const [, , renamed, restored, deleted] = await entriesOf(app.db);
    expect(renamed).toMatchObject({
      type: "processes.renamed",
      changes: [{ fields: { name: ["Venta", "Caja"] } }],
    });
    expect(phraseOf(renamed as never)).toBe("Le cambió el nombre al diagrama Caja");
    expect(restored).toMatchObject({ type: "processes.restored", counts: { versionsRemoved: 0 } });
    expect(phraseOf(restored as never)).toBe("Volvió a una versión anterior del diagrama Caja");
    expect(deleted).toMatchObject({
      type: "processes.deleted",
      counts: { versionsRemoved: 2 },
      changes: [{ table: "bpmn_diagram", kind: "delete" }],
    });
    expect(phraseOf(deleted as never)).toBe("Borró el diagrama Caja");
    expect(auditTypeCatalog.get("processes.deleted")?.tone).toBe("destructive");
  });

  it("RF-PN-08, RF-PN-14: a save over a version someone else saved is rejected, with nothing kept", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    await saveXml(app, { id, version: 1 }, { body: drawing(2) });
    expect((await entriesOf(app.db)).at(-1)).toMatchObject({
      type: "processes.saved",
      outcome: "rejected",
      outcomeCode: "diagram_changed",
      changes: [],
    });
  });
});
