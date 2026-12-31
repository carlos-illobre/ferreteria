// CU-25 (ADR-0060 §10): what the band says of what still waits on this device.
import { describe, expect, it } from "vitest";
import { bandTest } from "./offlineBandFixtures";

const { kept, says } = bandTest;

describe("what still waits", () => {
  it.each([
    [
      "RF-SC-36: one nobody can read",
      { kept: kept(0, { unreadable: [1] }) },
      ["urgent", "1 venta no se puede leer.", "No se va a registrar.", "Ver qué pasó → list"],
    ],
    [
      "RF-SC-36: several",
      { kept: kept(0, { unreadable: [1, 2] }) },
      ["urgent", "2 ventas no se pueden leer.", "No se van a registrar.", "Ver qué pasó → list"],
    ],
    [
      "RF-SC-25: one of an account taken away",
      { kept: kept(0, { closedAccount: [1] }) },
      [...["urgent", "1 venta es de una cuenta quitada.", "No se va a registrar."], "Ver qué pasó → list"],
    ],
    [
      "RF-SC-25: several",
      { kept: kept(0, { closedAccount: [1, 2] }) },
      [...["urgent", "2 ventas son de cuentas quitadas.", "No se van a registrar."], "Ver qué pasó → list"],
    ],
    [
      "RF-SC-17: one the server fails with",
      { kept: kept(1, { leftBehind: 1 }) },
      ["urgent", "1 venta no se pudo mandar.", "Sigue guardada en esta compu.", "1 venta guardada → list"],
    ],
    [
      "ADR-0060 §5: the ones it does not take for now",
      { kept: kept(0, { others: 2 }), isRefused: true },
      ["urgent", "2 ventas no se pudieron mandar.", "Siguen guardadas en esta compu."],
    ],
    [
      "RF-SC-24: another person's, without how many",
      { kept: kept(0, { others: 2 }), hasOthers: true, isRefused: true },
      [
        ...["info", "Hay cosas sin mandar de otra persona."],
        "Salen cuando entre en esta compu. Si ya no tiene cuenta, las saca quien puede «Resolver anomalías del negocio».",
      ],
    ],
    ["with internet, one on its way is not said", { kept: kept(1) }, null],
  ])("%s", (_, now, said) => {
    expect(says(now)).toEqual(said);
  });
});
