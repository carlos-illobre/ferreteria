// POST /api/anomalies/screenError (RF-AN-05, RF-AN-07, RF-CF-17, ADR-0052 §5): what a signed-in person's screen reports
// of an uncaught error, with each limit of securityLimits, and how it shows in Anomalías. Always 200 { kept }.
import { describe, expect, it } from "vitest";
import type { ScreenErrorReport } from "@modules/anomalies/shared/screenErrorSchema";
import { securityLimits } from "@shared/security/securityLimits";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { addSession } from "@backend/app/eventsFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { addPerson } from "@backend/app/roleFixtures";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { testApp, type TestApp } from "@backend/app/testApp";

const { screenErrorsPerSessionHour, newScreenErrorsPerDay, screenErrorBytes } = securityLimits;

const reportOf = (change: Partial<ScreenErrorReport> = {}): ScreenErrorReport => ({
  name: "TypeError",
  message: "Cannot read properties of null (reading 'focus')",
  screen: "/customer/:id",
  frames: [{ file: "/assets/sell-4f2a.js", fn: "Pe", line: 1, column: 20431 }],
  version: "Ab12Cd34",
  cause: "error",
  ...change,
});

const send = async (app: TestApp, body: unknown, headers = {}): Promise<[number, unknown]> => {
  const response = await app.request("/api/anomalies/screenError", postJson(body, headers));
  return [response.status, await response.json()];
};
const kept = [200, { kept: true }];
const notKept = [200, { kept: false }];

// Letters only, as many as asked: each one another error.
const nameOf = (index: number): string =>
  `E${String.fromCharCode(97 + (index % 26), 97 + Math.floor(index / 26))}`;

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
    await app.db.updateTable("anomaly").set({ data: null }).execute();
    expect(await shownAnomalies(app)).toMatchObject([{ what: "En /gone", detail: null }]);
  });
});

describe("RF-AN-07 RF-CF-17: the limits", () => {
  it.each([
    ["bigger than its cap", { ...reportOf(), extra: "x".repeat(screenErrorBytes) }],
    ["with an address with an id", reportOf({ screen: "/customer/4567" })],
    ["that is not a report", "boom"],
  ])("RF-AN-07: one %s is not kept, and it is not a suspicious request", async (_, body) => {
    const app = await testApp();
    expect(await send(app, body)).toEqual(notKept);
    expect(await shownAnomalies(app)).toEqual([]);
  });

  it("RF-AN-07: one that is not JSON is not kept", async () => {
    const app = await testApp();
    const response = await app.request("/api/anomalies/screenError", { method: "POST", body: "{" });
    expect([response.status, await response.json()]).toEqual(notKept);
  });

  it("RF-AN-07: past the reports of an hour, also too big ones, they are not kept and the account shows it", async () => {
    const app = await testApp();
    const theirs = await addSession(app, "computer", app.userId);
    const huge = { text: "x".repeat(screenErrorBytes) };
    for (let index = 0; index < screenErrorsPerSessionHour - 1; index++) await send(app, huge, theirs);
    expect(await send(app, reportOf(), theirs)).toEqual(kept);
    expect(await send(app, reportOf(), theirs)).toEqual(notKept);
    expect(await send(app, huge, theirs)).toEqual(notKept);
    expect(await send(app, reportOf())).toEqual(kept);
    const flood = (await shownAnomalies(app)).find(({ kind }) => kind === "security");
    expect(flood).toMatchObject({
      title: "Demasiados reportes de errores desde una cuenta",
      what: "user@example.com · 2 de más hoy",
      who: "user@example.com",
      detail: {
        facts: [
          ["Cuenta", "user@example.com"],
          ["Tope por hora", "20 reportes"],
          ["No se guardaron", "2"],
        ],
      },
      ...{ alt: "Ver las cuentas", origin: "/admin", reviewMode: "confirm" },
    });
  });

  it("RF-AN-07: past the new errors of a day, the next ones go to «Otros errores de pantalla»", async () => {
    const app = await testApp();
    let headers = {};
    for (let index = 0; index < newScreenErrorsPerDay + 2; index++) {
      if (index % screenErrorsPerSessionHour === 0) headers = await addSession(app, "computer", app.userId);
      expect(await send(app, reportOf({ name: nameOf(index) }), headers)).toEqual(kept);
    }
    const shown = await shownAnomalies(app);
    expect(shown).toHaveLength(newScreenErrorsPerDay + 1);
    expect(shown.find(({ title }) => title === "Otros errores de pantalla")).toMatchObject({
      what: "Más de 50 errores distintos en un día",
      who: "Alguien que entró",
      detail: {
        facts: [
          ["Distintos ese día", "50"],
          ["Juntados acá", "2"],
        ],
      },
    });
  });
});

it("RF-AN-07: an older session, without its own mark, is limited by its account", async () => {
  const app = await testApp();
  await app.db.updateTable("session").set({ ref: null }).execute();
  expect(await send(app, reportOf())).toEqual(kept);
});
