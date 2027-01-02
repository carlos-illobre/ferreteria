// RF-AU-13 (ADR-0050 §5): «Registro cambiado por fuera de la aplicación» still shows when its data is not what its
// kind stores: its title and what it is about, to mark reviewed.
import { describe, expect, it } from "vitest";
import type { LookFacts } from "./anomalyLook";
import { auditLooks } from "./auditLooks";

const facts: LookFacts = {
  ...{
    subject: "Actividad",
    data: { seq: "x" },
    originId: null,
    products: new Map(),
    requests: new Map(),
    cash: new Map(),
  },
  ...{
    who: "Ferrebress",
    times: 1,
    on: "hoy",
    closedOn: null,
    at: new Date(0),
    now: new Date("2026-12-16T15:00:00.000Z"),
  },
};

describe("the look of the activity record's anomaly", () => {
  it("RF-AU-13: data of another shape shows the title and «Actividad», only to mark reviewed", () => {
    expect(auditLooks.auditChainBroken(facts)).toMatchObject({
      kind: "security",
      title: "Registro cambiado por fuera de la aplicación",
      what: "Actividad",
      fix: "Marcar revisada",
      detail: null,
    });
  });
});
