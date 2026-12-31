// How the unexpected errors of the server and the suspicious requests show (CU-03, RF-AN-03, RF-AN-05, RF-AN-06,
// RF-AU-11, ADR-0052 §4 and §6), as approved: from what really fails or is refused, and one stored without data.
import { afterEach, describe, expect, it, vi } from "vitest";
import { failTestModules } from "@backend/app/failuresFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { recordFailure } from "@backend/app/recordFailure";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { Anomaly } from "@shared/anomalies/types";
import { addGeneric } from "./anomalyPermissionsFixtures";

afterEach(() => {
  vi.unstubAllEnvs();
});

const everything = ["anomalies.view", "anomalies.errors", "sell.charge"];

const failAt = (app: TestApp, where: string, status?: number): Promise<void> => {
  const error = new RangeError("Invalid array length");
  error.stack = `RangeError: Invalid array length\n    at chargeSale (${process.cwd()}/dist/backend/main.js:1:2)`;
  const clock = (): Date => new Date("2026-12-16T13:05:00.000Z");
  return recordFailure({ db: app.db, clock }, { where, error, ...(status ? { status } : {}) });
};
const said = (anomalies: Anomaly[], what: string): string =>
  JSON.stringify(anomalies.find((anomaly) => anomaly.what === what));

describe("«Error inesperado en el servidor»", () => {
  it("RF-AN-05 RF-AN-06: what the person was doing, how many times, the version and where the code failed", async () => {
    vi.stubEnv("VERSION", "0123456789abcdef0123456789abcdef01234567");
    const app = await testApp();
    await failAt(app, "POST /api/sell/charge", 500);
    await failAt(app, "POST /api/sell/charge", 500);
    expect(await shownAnomalies(app)).toMatchObject([
      {
        kind: "error",
        title: "Error inesperado en el servidor",
        what: "Al cobrar una venta",
        when: "Hoy, 10:05",
        who: "Ferrebress",
        repeats: { times: 2, last: "hoy 10:05" },
        detail: {
          type: "facts",
          note: "Algo falló en el servidor al cobrar una venta. Quien lo hacía vio «No se pudo guardar» y pudo reintentar. Pasale el detalle a quien arregla la aplicación.",
          facts: [
            ["Dónde", "Al cobrar una venta"],
            ["Versión", "0123456"],
          ],
          code: [
            "RangeError: Invalid array length",
            "POST /api/sell/charge · 500",
            "chargeSale · dist/backend/main.js",
          ],
        },
        ...{ fix: "Marcar revisada", alt: "", origin: "", review: null },
      },
    ]);
  });

  it("RF-AN-05: opening a screen, and what nobody waits for, say so", async () => {
    const app = await testApp();
    await failAt(app, "tarea del día: lateOrders");
    await failAt(app, "GET /api/orders/order/:id", 500);
    await failAt(app, "lectura de documentos: invoice", 502);
    const shown = await shownAnomalies(app);
    expect(said(shown, "Al leer una foto")).toContain("vio «No se pudo leer la foto» y pudo reintentar.");
    expect(said(shown, "Al abrir Pedidos")).toContain("vio «No se pudo cargar» y pudo reintentar.");
    const task = said(shown, "Al hacer las tareas del día");
    expect(task).toContain("Nadie vio nada en la pantalla.");
    expect(task).toContain('"RangeError: Invalid array length","tarea del día: lateOrders","chargeSale');
    expect(task).not.toContain("repeats");
  });
});

describe("«Pedido que la pantalla no ofrece»", () => {
  it("RF-AU-11 RF-AN-06: the account, how many that day, what was asked and why it was refused", async () => {
    const app = await testApp(failTestModules);
    await holdOnly(app, ["sell.charge"]);
    const post = (path: string): Promise<Response> => app.request(path, postJson({}));
    await post("/api/admin/giveRole");
    await post("/api/admin/giveRole");
    await post("/api/failTest/refuse/400/invalid_body");
    app.setNow("2026-12-17T15:00:00.000Z");
    await post("/api/admin/params");
    app.setNow("2026-12-18T15:00:00.000Z");
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
    const suspicious = (await shownAnomalies(app)).filter(({ kind }) => kind === "security");
    expect(suspicious).toMatchObject([
      { what: "user@example.com · 1 pedido ayer" },
      {
        kind: "security",
        title: "Pedido que la pantalla no ofrece",
        what: "user@example.com · 3 pedidos el miércoles",
        who: "user@example.com",
        repeats: { times: 3, last: "miércoles 12:00" },
        detail: {
          type: "facts",
          note: "Llegaron pedidos que la pantalla nunca le ofrece a esta cuenta: puede ser alguien probando la aplicación por fuera, o una sesión robada. No se hizo nada.",
          facts: [
            ["Cuenta", "user@example.com"],
            ["Qué pidió", "Dar un rol (2) · Hacer un pedido a la aplicación (1)"],
            ["Motivo", "No tiene esos permisos · Mandó datos que la pantalla nunca manda"],
          ],
        },
        ...{ fix: "Marcar revisada", alt: "Ver las cuentas", origin: "/users", reviewMode: "confirm" },
      },
    ]);
  });
});

it("S5 SRV-2: what did not fit and going past what is counted in an hour are said", async () => {
  const app = await testApp();
  const id = await addGeneric(app, "suspiciousRequest", app.userId);
  const requests = [{ where: "POST /api/roles/save", code: "no_permission", times: 1 }];
  await app.db
    .updateTable("anomaly")
    .set({ data: JSON.stringify({ requests, others: 7, isCapped: true }) })
    .where("id", "=", id)
    .execute();
  const shown = JSON.stringify(await shownAnomalies(app));
  expect(shown).toContain('["Qué pidió","Guardar un rol (1) · Otros pedidos (7)"]');
  expect(shown).toContain('["Ojo","Llegaron muchos más de los que se cuentan por hora"]');
});

it("CU-03: one stored without its data still shows its title and what it is about", async () => {
  const app = await testApp();
  await holdOnly(app, everything);
  await addGeneric(app, "serverError", "POST /api/sell/charge");
  await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
  await addGeneric(app, "suspiciousRequest", app.userId);
  const shown = (await shownAnomalies(app)).map(({ what, detail }) => [what, detail]);
  expect(shown).toEqual(
    expect.arrayContaining([
      ["Al cobrar una venta", null],
      ["Ferrebress · 1 pedido hoy", null],
    ]),
  );
});

it("RF-AU-11: a reason that is no longer among the suspicious codes shows as it was stored", async () => {
  const app = await testApp();
  const id = await addGeneric(app, "suspiciousRequest", app.userId);
  const requests = [{ where: "POST /api/roles/save", code: "old_code", times: 1 }];
  await app.db
    .updateTable("anomaly")
    .set({ data: JSON.stringify({ requests }) })
    .where("id", "=", id)
    .execute();
  expect(JSON.stringify(await shownAnomalies(app))).toContain('["Motivo","old_code"]');
});
