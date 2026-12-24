// POST /api/anomalies/screenError (RF-AN-05, RF-AN-07, RF-CF-17, ADR-0052 §5): what a signed-in person's screen reports
// of an uncaught error and how it shows in Anomalías. Its limits: screenErrorLimits.test.ts.
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { addSession } from "@backend/app/eventsFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { addPerson } from "@backend/app/roleFixtures";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { testApp } from "@backend/app/testApp";
import { kept, reportOf, send } from "./screenErrorFixtures";

describe("what a screen reports", () => {
  it("RF-AN-05: anyone signed in, also without roles; the screen as declared, hidden data and nobody's name", async () => {
    const app = await testApp();
    await addPerson(app, { id: "usuario2" });
    const theirs = await addSession(app, "phone", "usuario2");
    const report = reportOf({ message: 'No customer "Juan" of usuario9@ejemplo.com, tel. 11 4567-8901' });
    expect(await send(app, report, theirs)).toEqual(kept);
    expect(await send(app, report, theirs)).toEqual(kept);
    const row = await app.db.selectFrom("anomaly").selectAll().executeTakeFirstOrThrow();
    expect(row.user_id).toBeNull();
    for (const personal of ["usuario2", "usuario9", "Juan", "4567"])
      expect(JSON.stringify(row)).not.toContain(personal);
    expect(await shownAnomalies(app)).toMatchObject([
      {
        ...{ kind: "error", title: "Error inesperado en la pantalla", what: "En Cliente" },
        ...{ who: "Alguien que entró", repeats: { times: 2, last: "hoy 12:00" } },
        detail: {
          note: "La pantalla de alguien tuvo un error y lo mandó sola, sin mostrarle nada a la persona.",
          facts: [
            ["Pantalla", "Cliente"],
            ["Versión", "Ab12Cd34"],
          ],
          code: [
            'TypeError: No customer "…" of …, tel. …',
            "/customer/:id · error",
            "Pe · assets/sell-4f2a.js:1:20431",
          ],
        },
        ...{ fix: "Marcar revisada", alt: "", origin: "" },
      },
    ]);
    await holdOnly(app, ["anomalies.view"]);
    expect(await shownAnomalies(app)).toEqual([]);
  });

  it("RF-AU-02 ADR-0052 §8: it is no action of the person: nothing in the audit", async () => {
    const app = await testApp();
    await send(app, reportOf());
    expect(await entriesOf(app.db)).toEqual([]);
  });

  it("RF-AN-07: without a session, nothing", async () => {
    const app = await testApp();
    expect((await send(app, reportOf(), { Cookie: "" }))[0]).toBe(401);
    expect(await app.db.selectFrom("anomaly").select("id").execute()).toEqual([]);
  });

  it("CU-03: a screen that is gone, or one stored without its data, still shows", async () => {
    const app = await testApp();
    await send(app, reportOf({ screen: "/gone" }));
    expect((await shownAnomalies(app))[0]?.detail).toMatchObject({
      facts: expect.arrayContaining([["Pantalla", "Ya no existe"]]),
    });
    await app.db.updateTable("anomaly").set({ data: null }).execute();
    expect(await shownAnomalies(app)).toMatchObject([
      { what: "En una pantalla que ya no existe", detail: null },
    ]);
  });
});
