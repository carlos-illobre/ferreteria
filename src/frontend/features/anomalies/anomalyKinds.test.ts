// CU-03 RF-AN-01 RF-AN-03: each kind of anomaly has its chip, with its name, icon and color.
import { describe, expect, it } from "vitest";
import { anomalyKinds } from "./anomalyKinds";

describe("the kinds of anomaly (RF-AN-01)", () => {
  it("RF-AN-01 RF-AN-03: one chip per kind, the security, backup and error ones last, in the order the filter shows them", () => {
    expect(Object.values(anomalyKinds).map(({ label }) => label)).toEqual([
      "Precio",
      "Planilla",
      "Conteo",
      "Provisorio",
      "Caja",
      "Pedido",
      "Sin internet",
      "Sueldos",
      "Seguridad",
      "Copias",
      "Errores",
    ]);
  });
});
