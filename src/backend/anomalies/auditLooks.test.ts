// RF-AU-13 (ADR-0050 §5): «Registro cambiado por fuera de la aplicación» still shows when its data is not what its
// kind stores: its title and what it is about, to mark reviewed.
import { describe, expect, it } from "vitest";
import { auditLooks } from "./auditLooks";

const facts = {
  subject: "Actividad",
  originId: null,
  products: new Map(),
  requests: new Map(),
  examples: [],
  closedOn: null,
};

describe("the look of the activity record's anomaly", () => {
  it("RF-AU-13: data of another shape shows the title and «Actividad», only to mark reviewed", () => {
    expect(auditLooks.auditChainBroken({ ...facts, data: { seq: "x" } })).toMatchObject({
      kind: "security",
      title: "Registro cambiado por fuera de la aplicación",
      what: "Actividad",
      fix: "Marcar revisada",
      detail: null,
    });
  });
});
