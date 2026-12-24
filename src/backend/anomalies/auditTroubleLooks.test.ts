// How what kept an action out of Actividad shows (S4 SRV-2 and SRV-10, CU-03, RF-AN-04, ADR-0050 §4).
import { describe, expect, it } from "vitest";
import type { AnomalyType } from "@shared/anomalies/types";
import { lookOf, storedLookOf } from "./anomaliesFixtures";

const requests = [
  { where: "POST /api/login/confirm/cancelled", times: 1200 },
  { where: "POST /api/login/confirm/options", times: 1 },
  { where: "POST /api/admin/giveRole", times: 2 },
];
const look = {
  ...{ kind: "security", fix: "Marcar revisada", alt: "Ver las cuentas", origin: "/admin" },
  ...{ what: "user@example.com · 1 hoy", who: "user@example.com", reviewMode: "confirm" },
} as const;
const asked = "Entrar o confirmar quién es (1.201) · Dar un rol (2)";

describe("what kept an action out of Actividad", () => {
  it("S4 SRV-2: an entry that could not be written: who, what they did and that the change stays", async () => {
    expect(await lookOf("auditUnwritten", "x", { requests })).toMatchObject({
      ...look,
      title: "Una acción no quedó en Actividad",
      detail: {
        type: "facts",
        note: expect.stringContaining("Si la acción cambió algo, el cambio quedó hecho."),
        facts: [
          ["Cuenta", "user@example.com"],
          ["Qué hizo", asked],
        ],
      },
    });
  });

  it("S4 SRV-10: too many that changed nothing: who, the limit and what they asked for past it", async () => {
    expect(await lookOf("auditFlood", "x", { requests })).toMatchObject({
      ...look,
      title: "Demasiadas acciones que no cambiaron nada",
      detail: {
        type: "facts",
        note: expect.stringContaining("Lo que sí cambió algo está todo en Actividad."),
        facts: [
          ["Cuenta", "user@example.com"],
          ["Tope por hora", "60 pedidos"],
          ["Qué pidió de más", asked],
        ],
      },
    });
  });

  it.each<AnomalyType>(["auditUnwritten", "auditFlood"])(
    "CU-03: %s with data of another shape still shows",
    async (type) => {
      expect(await storedLookOf(type, "x", null)).toMatchObject({ ...look, detail: null });
    },
  );
});
