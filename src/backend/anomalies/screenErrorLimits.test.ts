// The limits of what screens report (RF-AN-07, RF-CF-17, S5 SRV-4, ADR-0052 §5), each from securityLimits: its size, the
// reports an hour and the new errors a day of an account; and that going past them always shows.
import { describe, expect, it } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { addSession } from "@backend/app/eventsFixtures";
import { addPerson } from "@backend/app/roleFixtures";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { testApp } from "@backend/app/testApp";
import { kept, nameOf, notKept, reportOf, send } from "./screenErrorFixtures";

const { screenErrorsPerAccountHour, newScreenErrorsPerDay, newScreenErrorsPerAccountDay, screenErrorBytes } =
  securityLimits;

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
    for (let index = 0; index < screenErrorsPerAccountHour - 1; index++) await send(app, huge, theirs);
    expect(await send(app, reportOf(), theirs)).toEqual(kept);
    expect(await send(app, reportOf(), theirs)).toEqual(notKept);
    expect(await send(app, huge, theirs)).toEqual(notKept);
    // The same account from another session is the same account (S5 SRV-4); another one is not.
    expect(await send(app, reportOf())).toEqual(notKept);
    await addPerson(app, { id: "usuario2" });
    expect(await send(app, reportOf(), await addSession(app, "phone", "usuario2"))).toEqual(kept);
    const flood = (await shownAnomalies(app)).find(({ kind }) => kind === "security");
    expect(flood).toMatchObject({
      title: "Demasiados reportes de errores desde una cuenta",
      what: "user@example.com · 3 de más hoy",
      who: "user@example.com",
      detail: {
        facts: [
          ["Cuenta", "user@example.com"],
          ["Tope por hora", "20 reportes"],
          ["Tope por día", "10 errores distintos"],
          ["De más", "3"],
        ],
      },
      ...{ alt: "Ver las cuentas", origin: "/admin", reviewMode: "confirm" },
    });
  });

  it("S5 SRV-4: past an account's new errors of a day they go to «Otros errores de pantalla», which shows the last, and the account shows", async () => {
    const app = await testApp();
    for (let index = 0; index < newScreenErrorsPerAccountDay + 2; index++)
      expect(await send(app, reportOf({ name: nameOf(index) }))).toEqual(kept);
    await addPerson(app, { id: "usuario2" });
    const theirs = await addSession(app, "phone", "usuario2");
    expect(await send(app, reportOf({ name: "Real", screen: "/sell" }), theirs)).toEqual(kept);
    const shown = await shownAnomalies(app);
    expect(shown.filter(({ title }) => title === "Error inesperado en la pantalla")).toHaveLength(
      newScreenErrorsPerAccountDay + 1,
    );
    expect(shown.some(({ what }) => what === "En Vender")).toBe(true);
    expect(shown.find(({ kind }) => kind === "security")?.what).toBe("user@example.com · 2 de más hoy");
    expect(shown.find(({ title }) => title === "Otros errores de pantalla")).toMatchObject({
      what: "Los que pasaron el tope de errores distintos por día",
      who: "Alguien que entró",
      detail: {
        facts: [
          ["Distintos por día", String(newScreenErrorsPerDay)],
          ["Juntados acá", "2"],
        ],
        code: expect.arrayContaining([expect.stringContaining(nameOf(newScreenErrorsPerAccountDay + 1))]),
      },
    });
    await app.db.updateTable("anomaly").set({ data: null }).where("subject", "=", "other").execute();
    const other = (await shownAnomalies(app)).find(({ title }) => title === "Otros errores de pantalla");
    expect(other?.detail).not.toHaveProperty("code");
  });
});
