// How the anomalies of what was sold without internet show (CU-03, CU-25, RF-AN-03, RF-SC-15, RF-SC-16, RF-SC-18).
import { describe, expect, it } from "vitest";
import { lookOf, storedLookOf } from "./anomaliesFixtures";

const sales = {
  kind: "offline",
  alt: "Ver las ventas",
  origin: "/sales",
  fix: "Marcar revisada",
  what: "Algo",
};

describe("the anomalies of what was sold without internet", () => {
  it.each([
    ["offlineLate", { day: "2026-12-16", isCashClosed: true }, /caja de ese día ya estaba cerrada/],
    ["offlineLate", { day: "2026-12-16", isCashClosed: false }, /en el día en que se hicieron/],
    ["offlineTime", { day: "2026-12-16" }, /puede no ser exacta/],
    ["offlineMissing", { missing: 2 }, /pero no llegaron/],
  ] as const)("RF-AN-03: %s %j", async (type, data, note) => {
    const look = { ...sales, detail: { type: "facts", note: expect.stringMatching(note), facts: [] } };
    expect(await storedLookOf(type, "Algo", data)).toMatchObject(look);
  });

  const total = { charged: 900, expected: 1000, surcharge: 0, surchargeToday: 0, isExplained: true };

  it.each([
    ["the rounding changed", {}, /^El redondeo cambió/],
    ["the surcharge changed", { surchargeToday: 10 }, /recargo de 0 % y hoy es de 10 %/],
    ["nothing explains it", { isExplained: false }, /^El total no sale de los precios/],
  ])("RF-SC-15: another total: %s", async (_, change, note) => {
    expect(await lookOf("offlineTotal", "Algo", { ...total, ...change })).toMatchObject({
      ...{ ...sales, title: "Venta sin internet con otro total" },
      detail: {
        ...{ type: "compare", expected: ["Hoy sería", 1000], found: ["Se cobró", 900] },
        note: expect.stringMatching(note),
      },
    });
  });

  it("RF-AN-01: with other data, only its title", async () => {
    const title = "Venta sin internet con otro total";
    expect(await storedLookOf("offlineTotal", "Algo", null)).toMatchObject({ ...sales, title, detail: null });
  });
});
