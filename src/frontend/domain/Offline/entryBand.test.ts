// CU-25 RF-SC-32 RF-SC-34 (ADR-0060 §10): what Ingreso says.
import { expect, it } from "vitest";
import { entryBand } from "./entryBand";

const today = "2026-12-16";
const said = (now: Partial<Parameters<typeof entryBand>[0]>): string | null => {
  const band = entryBand({ isCut: false, waiting: 0, keptOn: null, today, ...now });
  return band && `${band.head} ${band.rest}`;
};

it("nothing with internet and nothing waiting", () => expect(said({})).toBeNull());

it("RF-SC-32: in a cut, how to come in", () => {
  expect(said({ isCut: true, waiting: 3 })).toBe(
    "Sin internet. Para entrar, compartí los datos del celular con esta compu. Después podés cortarlos.",
  );
});

it("RF-SC-34: something waits: from yesterday, only when it was", () => {
  expect(said({ waiting: 3, keptOn: "2026-12-15" })).toBe(
    "Hay ventas de ayer sin mandar en esta compu. Salen cuando entre quien las hizo. Si ya no tiene cuenta, las saca quien puede «Resolver anomalías del negocio».",
  );
  expect(said({ waiting: 1, keptOn: today })).toBe(
    "Hay ventas sin mandar en esta compu. Salen cuando entre quien las hizo. Si ya no tiene cuenta, las saca quien puede «Resolver anomalías del negocio».",
  );
});
