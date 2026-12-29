// CU-25 (ADR-0060 §10): what the band says at each moment, word for word as it was approved.
import { describe, expect, it } from "vitest";
import type { KeptHere } from "./keptHere";
import { offlineBand, type OfflineNow } from "./offlineBand";

const nothing: KeptHere = { sales: [], others: 0, unreadable: [], leftBehind: 0 };
const kept = (count: number, rest: Partial<KeptHere> = {}): KeptHere => ({
  ...nothing,
  sales: Array.from({ length: count }, (_, at) => ({
    ...{ id: String(at), at: "2026-12-16T13:52:00.000Z", products: 1 },
    ...{ paymentMethod: "cash" as const, total: 1000 },
  })),
  ...rest,
});
const quiet: OfflineNow = {
  ...{ isCut: false, isReady: true, limit: "far", hours: 12, heardAt: "10:40", until: "22:40" },
  ...{ kept: nothing, sending: null, told: null, isEntryReady: false },
  ...{ hasOthers: false, isRefused: false, yesterday: "2026-12-15" },
};
const says = (now: Partial<OfflineNow>): [string, string, string, string?] | null => {
  const band = offlineBand({ ...quiet, ...now });
  if (!band) return null;
  const said: [string, string, string] = [band.tone, band.head, band.rest];
  return band.action ? [...said, `${band.action.label} → ${band.action.opens}`] : said;
};
const told = { sales: 3, total: 89_000, review: 0, isBack: true, day: "2026-12-16" };

it("with internet and nothing waiting, nothing", () => expect(says({})).toBeNull());

describe("in a cut", () => {
  it.each([
    [
      "RF-SC-07: go on selling",
      {},
      ["urgent", "Sin internet: seguí vendiendo.", "Precios y stock de las 10:40."],
    ],
    [
      "RF-SC-12: with the ones kept",
      { kept: kept(3) },
      [
        ...["urgent", "Sin internet: seguí vendiendo.", "Precios y stock de las 10:40."],
        "3 ventas guardadas → list",
      ],
    ],
    [
      "RF-SC-11: in its last hour, until when",
      { limit: "near" as const, kept: kept(1) },
      [
        ...["urgent", "Sin internet: seguí vendiendo hasta las 22:40."],
        ...["Para seguir después, compartí un minuto los datos del celular.", "1 venta guardada → list"],
      ],
    ],
    [
      "RF-SC-11: past the limit, why",
      { limit: "over" as const },
      [
        ...["urgent", "Pasaron 12 horas sin internet."],
        "Para seguir, compartí un minuto los datos del celular.",
      ],
    ],
    [
      "RF-SC-03: off, or before it is ready, as always; what was kept is still in sight",
      { isReady: false, kept: kept(2) },
      [
        ...["urgent", "Sin conexión.", "Lo que estás cargando queda en pantalla."],
        "2 ventas guardadas → list",
      ],
    ],
  ])("%s", (_, now, said) => {
    expect(says({ isCut: true, ...now })).toEqual(said);
  });
});

describe("back", () => {
  it.each([
    [
      "RF-SC-13: going",
      { sending: { at: 2, of: 3, isBack: true } },
      ["success", "Volvió internet.", "Mandando 2 de 3 ventas…"],
    ],
    [
      "RF-SC-34: going, since another day",
      { sending: { at: 1, of: 1, isBack: false } },
      ["success", "", "Mandando 1 de 1 venta…"],
    ],
    [
      "RF-SC-14: all of them",
      { told },
      ["success", "Volvió internet.", "Se guardaron 3 ventas por $ 89.000."],
    ],
    [
      "RF-SC-14: one for review",
      { told: { ...told, sales: 1, total: 7000, review: 1 } },
      [
        ...["success", "Volvió internet.", "Se guardó 1 venta por $ 7.000. 1 quedó para revisar."],
        "Ver cuál → review",
      ],
    ],
    [
      "RF-SC-14: only for review",
      { told: { ...told, sales: 0, review: 2, isBack: false, day: null } },
      ["success", "", "2 ventas quedaron para revisar.", "Ver cuáles → review"],
    ],
    [
      "RF-SC-34: yesterday's",
      { told: { ...told, isBack: false, day: "2026-12-15" } },
      ["success", "", "Se guardaron 3 ventas de ayer por $ 89.000.", "Ver cuáles → day"],
    ],
    [
      "RF-SC-32: came in during a cut",
      { isEntryReady: true },
      ["success", "Listo: podés seguir sin internet.", "Ya podés cortar los datos del celular."],
    ],
  ])("%s", (_, now, said) => {
    // What still waits comes after.
    expect(says({ kept: kept(0, { unreadable: [1] }), ...now })).toEqual(said);
  });
});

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
      ["info", "Hay cosas sin mandar de otra persona.", "Salen cuando entre en esta compu."],
    ],
    ["with internet, one on its way is not said", { kept: kept(1) }, null],
  ])("%s", (_, now, said) => {
    expect(says(now)).toEqual(said);
  });
});
