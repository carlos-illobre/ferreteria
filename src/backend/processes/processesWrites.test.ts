// Creating, renaming, setting back and deleting a diagram (CU-22 RF-PN-01, RF-PN-07, RF-PN-09, RF-PN-13; ADR-0051 §4).
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { createDiagramNamed, drawing, saveXml } from "./processesFixtures";

const post = (app: TestApp, action: string, body: unknown): Promise<Response> =>
  app.request(`/api/processes/${action}`, postJson(body));

const answer = async (response: Promise<Response>): Promise<[number, unknown]> => {
  const done = await response;
  return [done.status, await done.json()];
};

describe("Procesos' writes", () => {
  it("RF-PN-01: a new diagram at version 1; the same name again, 409 diagram_name_taken", async () => {
    const app = await testApp();
    expect(await answer(post(app, "create", { name: "Venta", description: "Mostrador" }))).toEqual([
      200,
      { id: expect.any(String), version: 1 },
    ]);
    expect(await answer(post(app, "create", { name: "VENTA", description: "" }))).toEqual([
      409,
      { code: "diagram_name_taken", message: "Another diagram already has that name." },
    ]);
  });

  it("ADR-0028 §6: the same Idempotency-Key creates once and answers the same", async () => {
    const app = await testApp();
    const headers = { "Idempotency-Key": crypto.randomUUID() };
    const create = (): Promise<Response> =>
      app.request("/api/processes/create", postJson({ name: "Venta", description: "" }, headers));
    const first = await answer(create());
    expect(await answer(create())).toEqual(first);
    expect(await app.db.selectFrom("bpmn_diagram").select("id").execute()).toHaveLength(1);
  });

  it("ADR-0051 §4: a new name and description keep the drawing and its version; an old version, 409", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    const read = { name: "Venta", description: "" };
    const renamed = { id, version: 1, name: "Venta en el mostrador", description: "Con la caja", read };
    expect(await answer(post(app, "rename", renamed))).toEqual([200, { id, version: 1 }]);
    await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    const [status, body] = await answer(post(app, "rename", { ...renamed, name: "Otra" }));
    expect([status, (body as { code: string }).code]).toEqual([409, "diagram_changed"]);
    expect(await answer(post(app, "rename", { ...renamed, id: "nope", name: "Otra" }))).toEqual([
      404,
      { code: "diagram_not_found", message: "The diagram is not there." },
    ]);
  });

  it("RF-PN-07: «Volver a esta versión» saves that version again as the new one", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    await saveXml(app, { id, version: 2 }, { body: drawing(2) });
    expect(await answer(post(app, "restore", { id, version: 3, from: 2 }))).toEqual([
      200,
      { id, version: 4, name: "Venta", notices: [] },
    ]);
    const { xml } = await app.db.selectFrom("bpmn_diagram").select("xml").executeTakeFirstOrThrow();
    expect(xml).toBe(drawing(1));
    expect((await post(app, "restore", { id, version: 4, from: 99 })).status).toBe(404);
  });

  it("RF-PN-09: deleting takes its versions along; at an old version, 409; again, 404", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    const read = { name: "Venta", description: "" };
    expect((await post(app, "delete", { id, version: 1, read })).status).toBe(409);
    expect(await answer(post(app, "delete", { id, version: 2, read }))).toEqual([200, { id }]);
    expect(await app.db.selectFrom("bpmn_diagram_version").selectAll().execute()).toEqual([]);
    expect((await post(app, "delete", { id, version: 2, read })).status).toBe(404);
  });

  it.each([
    ["rename", { id: "x", version: -1, name: "Venta", description: "" }, "invalid_value"],
    ["restore", { id: "x", version: 1, from: "2" }, "invalid_body"],
    ["delete", { id: "", version: 1 }, "invalid_value"],
  ])("RNF-30: %s with an invalid body answers 400", async (action, body, code) => {
    const app = await testApp();
    const [status, refused] = await answer(post(app, action, body));
    expect([status, (refused as { code: string }).code]).toEqual([400, code]);
  });
});
