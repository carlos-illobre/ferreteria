// The numbers of Procesos (CU-22 RF-PN-13, ADR-0051 §7, ADR-0049 §6): the earlier versions kept come from
// «Parámetros» and are cut to the module's bounds; size, elements and total room come from the security file only.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { paramCatalog } from "@shared/admin/paramCatalog";
import { processLimits } from "@shared/processes/processLimits";
import { securityLimits } from "@shared/security/securityLimits";
import { toE4 } from "@shared/units/toE4";
import { createDiagramNamed, drawing, saveXml } from "./processesFixtures";

const setParam = async (app: TestApp, id: string, value: number): Promise<void> => {
  await app.db
    .insertInto("param")
    .values({ id, value_e4: toE4(value), updated_at: "2026-12-16T15:00:00.000Z" })
    .execute();
};

// Saves the diagram this many times and says which earlier versions are kept.
const keptAfter = async (app: TestApp, saves: number): Promise<number> => {
  const { id } = await createDiagramNamed(app, "Venta");
  for (let version = 1; version <= saves; version += 1)
    await saveXml(app, { id, version }, { body: drawing(version % 2) });
  return (await app.db.selectFrom("bpmn_diagram_version").select("version").execute()).length;
};

describe("Procesos' numbers", () => {
  it("RF-PN-13: «Versiones anteriores que se guardan» starts at 20, from 0 to 50, in the parameters", () => {
    expect(paramCatalog.diagramVersions).toEqual({ initial: 20, min: 0, max: 50 });
  });

  it("RF-PN-13: the versions of «Parámetros» rule each save", async () => {
    const app = await testApp();
    await setParam(app, "diagramVersions", 2);
    expect(await keptAfter(app, 4)).toBe(2);
  });

  it("RF-PN-13: with 0 none is kept", async () => {
    const app = await testApp();
    await setParam(app, "diagramVersions", 0);
    expect(await keptAfter(app, 2)).toBe(0);
  });

  it("RF-PN-13: a value past the module's bounds is cut to 50 when read", () => {
    expect(processLimits(80).versionsKept).toBe(50);
    expect(processLimits(-3).versionsKept).toBe(0);
  });

  it("RF-PN-13, ADR-0049 §6: the size, elements and room are the security file's, cut to the module's bounds", () => {
    expect(processLimits(20)).toEqual({
      maxBytes: securityLimits.diagramBytes,
      maxElements: securityLimits.diagramElements,
      maxTotalBytes: securityLimits.diagramsTotalBytes,
      maxDiagrams: securityLimits.diagramsMax,
      versionsKept: 20,
    });
  });

  it("RF-PN-13, ADR-0049 §6: a row of param with a security number's id changes nothing", async () => {
    const app = await testApp();
    await setParam(app, "diagramElements", 5000);
    await setParam(app, "diagramBytes", 2 * 1024 * 1024);
    const { id } = await createDiagramNamed(app, "Venta");
    const response = await saveXml(
      app,
      { id, version: 1 },
      { body: drawing(securityLimits.diagramElements / 2) },
    );
    expect(((await response.json()) as { code: string }).code).toBe("too_many_elements");
  });

  it("RF-PN-13, ADR-0049 §6: «Parámetros» does not take a security number of Procesos", async () => {
    const app = await testApp();
    for (const id of ["diagramBytes", "diagramElements", "diagramsTotalBytes"]) {
      const response = await app.request("/api/admin/params", postJson({ values: { [id]: 1 } }));
      expect(response.status).toBe(400);
    }
    const versions = await app.request("/api/admin/params", postJson({ values: { diagramVersions: 5 } }));
    expect(versions.status).toBe(200);
  });

  it("RF-PN-07 RF-PN-13: «Parámetros» takes the versions from 0 to 50, and refuses 51", async () => {
    const app = await testApp();
    for (const [value, status] of [
      [0, 200],
      [50, 200],
      [51, 400],
      [-1, 400],
    ] as const) {
      const response = await app.request(
        "/api/admin/params",
        postJson({ values: { diagramVersions: value } }),
      );
      expect(response.status).toBe(status);
    }
  });

  it("RF-PN-13: past the total room, 409 diagrams_space_full and nothing changes", async () => {
    const app = await testApp();
    const { id } = await createDiagramNamed(app, "Venta");
    // The room as if every other byte were taken: what is stored plus one more drawing does not fit.
    const { xml_bytes: used } = await app.db
      .selectFrom("bpmn_diagram")
      .select("xml_bytes")
      .executeTakeFirstOrThrow();
    await app.db
      .updateTable("bpmn_diagram")
      .set({ xml_bytes: securityLimits.diagramsTotalBytes - used })
      .where("id", "=", id)
      .execute();
    const response = await saveXml(app, { id, version: 1 }, { body: drawing(1) });
    expect([response.status, await response.json()]).toEqual([
      409,
      { code: "diagrams_space_full", message: "The diagrams have used all their room." },
    ]);
    const { version } = await app.db.selectFrom("bpmn_diagram").select("version").executeTakeFirstOrThrow();
    expect(version).toBe(1);
  });
});
