// How a sale made without internet that a person decides shows (CU-25, RF-SC-16; capture 10): every reason, what it was and
// what can be done with it.
import { describe, expect, it } from "vitest";
import { lookOf, storedLookOf } from "./anomaliesFixtures";

const data = (...reasons: string[]) => ({
  ...{ reviewId: "r", reasons, doneAt: "2026-12-16T14:05:00.000Z" },
  facts: [["Cinta aisladora 10 m", "$ 2.500"] as [string, string]],
});
const pending = "Se cobró, pero todavía no está registrada: el stock y la caja no la cuentan.";

describe("Venta sin internet para revisar", () => {
  it("RF-SC-16: why, when it was made and arrived, and what it was; it is recorded or left out", async () => {
    expect(await lookOf("offlineForReview", "1 producto · $ 3.000", data("no_permission"))).toMatchObject({
      ...{ kind: "offline", title: "Venta sin internet para revisar", what: "1 producto · $ 3.000" },
      ...{ fix: "Registrar igual", alt: "No registrar", seen: ["no_permission"] },
      detail: {
        type: "facts",
        note: `Cuando llegó, quien la hizo ya no tenía el permiso «Vender». ${pending}`,
        facts: [
          ["Hecha", "Hoy, 11:05"],
          ["Llegó", expect.stringMatching(/^Hoy, /)],
          ["Cinta aisladora 10 m", "$ 2.500"],
        ],
      },
    });
  });

  it("RF-SC-16: every reason, one this version does not know too, once each", async () => {
    const look = await lookOf("offlineForReview", "Algo", data("not_for_sale", "new", "newer"));
    const note = `Hay productos que ya no están a la venta. No se pudo registrar sola. ${pending}`;
    expect(look).toMatchObject({ detail: { note }, fix: "Registrar igual" });
  });

  it.each(["malformed", "repeated", "product_not_found", "customer_not_found", "line_without_price"])(
    "RF-SC-16: one that can never be recorded (%s) is only marked reviewed",
    async (reason) => {
      const look = await lookOf("offlineForReview", "Algo", data("no_permission", reason));
      expect(look).toMatchObject({ fix: "Marcar revisada", alt: "Ver las ventas", origin: "/sales" });
    },
  );

  it("RF-AN-01: with other data, only its title", async () => {
    const look = await storedLookOf("offlineForReview", "Algo", null);
    expect(look).toMatchObject({
      title: "Venta sin internet para revisar",
      detail: null,
      fix: "Marcar revisada",
    });
  });
});
