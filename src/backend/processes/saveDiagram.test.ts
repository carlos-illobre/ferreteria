// POST /api/processes/save (CU-22 RF-PN-07, RF-PN-11, RF-PN-19; ADR-0051 §4 to §6): the file as the body,
// checked by the module and stored as writeBpmn writes it, or refused.
import { describe, expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";
import { badFiles, goodFiles } from "@modules/bpmn/shared/fileFixtures";
import { defaultBpmnLimits } from "@modules/bpmn/shared/bpmnLimits";
import { readBpmn } from "@modules/bpmn/shared/readBpmn";
import { writeBpmn } from "@modules/bpmn/shared/writeBpmn";
import { securityLimits } from "@shared/security/securityLimits";
import { createDiagramNamed, drawing, saveXml } from "./processesFixtures";

const storedXml = async (app: Awaited<ReturnType<typeof testApp>>, id: string): Promise<string> =>
  (await app.db.selectFrom("bpmn_diagram").select("xml").where("id", "=", id).executeTakeFirstOrThrow()).xml;

describe("saving a diagram", () => {
  it("RF-PN-07: a save is the next version, with the diagram's name and no notices", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const response = await saveXml(app, { id, version: 1 }, { body: drawing(2) });
    expect([response.status, await response.json()]).toEqual([
      200,
      { id, version: 2, name: "Venta", notices: [] },
    ]);
    expect(await storedXml(app, id)).toBe(drawing(2));
  });

  it("RF-PN-11, RF-PN-19: what is stored is what writeBpmn writes, never the text received; with the notices", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const source = goodFiles["camunda-export.bpmn"] as string;
    const answer = (await (await saveXml(app, { id, version: 1 }, { body: source })).json()) as {
      notices: unknown[];
    };
    expect(answer.notices).toContainEqual({ code: "tasks_converted", count: 3 });
    const read = readBpmn(source, defaultBpmnLimits);
    if ("code" in read) throw new Error("camunda-export.bpmn should be read");
    expect(await storedXml(app, id)).toBe(writeBpmn(read.model, "Ferrebress"));
    expect(await storedXml(app, id)).not.toBe(source);
  });

  it("RF-PN-19: a file with a UTF-8 BOM is a diagram too", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const body = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode(drawing(1))]);
    expect((await saveXml(app, { id, version: 1 }, { body })).status).toBe(200);
  });

  it.each([
    ["doctype-external-entity.bpmn", 400, "doctype_not_allowed"],
    ["nested-entities.bpmn", 400, "doctype_not_allowed"],
    ["processing-instruction.bpmn", 400, "doctype_not_allowed"],
    ["deep-nesting.bpmn", 400, "broken_diagram"],
    ["no-drawing.bpmn", 400, "no_diagram_drawing"],
    ["broken-references.bpmn", 400, "broken_diagram"],
    ["repeated-ids.bpmn", 400, "broken_diagram"],
    ["other-xml.xml", 400, "not_bpmn"],
    ["two-participants.bpmn", 400, "too_many_participants"],
    ["nested-lanes.bpmn", 400, "nested_lanes"],
  ])("RF-PN-19: %s is refused by the route, %i %s, and nothing changes", async (file, status, code) => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const before = await storedXml(app, id);
    const response = await saveXml(app, { id, version: 1 }, { body: badFiles[file] as string });
    expect([response.status, ((await response.json()) as { code: string }).code]).toEqual([status, code]);
    expect(await storedXml(app, id)).toBe(before);
  });

  it("RF-PN-11: elements the editor does not draw, said in Spanish words with how many", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const response = await saveXml(
      app,
      { id, version: 1 },
      { body: badFiles["timer-and-subprocess.bpmn"] as string },
    );
    expect([response.status, await response.json()]).toEqual([
      400,
      {
        code: "unsupported_elements",
        message: "El archivo tiene elementos que el editor no dibuja: evento de tiempo (2), subproceso (1).",
      },
    ]);
  });

  // Each task brings its flow and their drawings: half as many tasks passes the elements, not the bytes.
  it("RF-PN-13: more elements than the security file allows, 413 too_many_elements", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const response = await saveXml(
      app,
      { id, version: 1 },
      { body: drawing(securityLimits.diagramElements / 2) },
    );
    expect([response.status, ((await response.json()) as { code: string }).code]).toEqual([
      413,
      "too_many_elements",
    ]);
  });

  it("RF-PN-19, ADR-0043 §5: a body past the diagram's size answers 413 before being read", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const body = `<${"x".repeat(securityLimits.diagramBytes)}`;
    const response = await saveXml(app, { id, version: 1 }, { body });
    expect([response.status, ((await response.json()) as { code: string }).code]).toEqual([
      413,
      "body_too_large",
    ]);
  });

  it("RF-PN-19: a body that is not text starting like XML answers 415", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    for (const body of ["{}", "<a>\u0000</a>", ""]) {
      expect((await saveXml(app, { id, version: 1 }, { body })).status).toBe(415);
    }
  });

  it("ADR-0051 §4: an address without the diagram and its version, or with a version that is no number, is 400", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    for (const query of [{}, { id }, { id, version: "uno" }]) {
      const response = await saveXml(app, query, { body: drawing(1) });
      expect([response.status, ((await response.json()) as { code: string }).code]).toEqual([
        400,
        "invalid_query",
      ]);
    }
  });
});
