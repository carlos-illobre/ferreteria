// RF-LP-09 RF-LP-21 ADR-0067 §8: whether each code is still the same product: its name, its pack, and the ones that came with another code.
import { describe, expect, it } from "vitest";
import {
  head,
  inForceOfProducts,
  listOf,
  pricesOf,
  questionOf,
  readAsking,
  talk,
  type Cells,
} from "./askingFixtures";
import { isSameName } from "./nameWords";

const names = ["Martillo bolita", "Pinza universal", "Sierra copa", "Cinta métrica 5 m", "Nivel de burbuja"];
type Row = [code: string, name: string, price: number];
const named = listOf(20)
  .slice(1)
  .map((row, at): Row => [String(row[0]), names[at] ?? `Broca ${at + 1} mm`, Number(row[2])]);
const rows: Cells = [head, ...named];
const before = inForceOfProducts(readAsking(rows).products);
const changed = (change: (row: Row, at: number) => Row): Cells => [
  head,
  ...named.map((row, at) => change(row, at + 1)),
];

describe("the name of each code (RF-LP-21)", () => {
  it.each([
    ["Martillo bolita", "MARTILLO  bolíta", true],
    ["Tornillo cabeza plana 8 mm", "Torn. cab. plana 8mm", true],
    ["Broca 6 mm", "Broca 8 mm", false],
    ["Martillo bolita", "Pinza universal", false],
    ["Martillo bolita", "", false],
    ["Xi de prueba", "X de pr", false],
    ["Cable tipo taller", "Cable tipo taller (precio por metro)", false],
    ["Cable x mts", "Cable por metro", true],
    ["Clavo punta París", "Clavo punta París x docena", false],
  ])("RF-LP-21: «%s» and «%s»", (one, other, isSame) => expect(isSameName(one, other)).toBe(isSame));

  it("RF-LP-21: names that slid against their codes are asked about; no, and each one stays as it was", () => {
    const slid = changed((row, at) => (at < 5 ? [row[0], names[at] as string, row[2]] : row));
    const sheet = readAsking(slid, { inForce: before });
    expect(sheet.causeKinds).toEqual(["renamed"]);
    expect(questionOf(sheet)).toMatchObject({
      ask: "¿Este código sigue siendo el mismo producto?",
      solves: 4,
      options: [{ text: "Sí, antes se llamaba «Martillo bolita»" }, { text: "No: que siga como estaba" }],
    });
    expect(talk(slid, { inForce: before }, ["No: que siga"]).sheet).toMatchObject({
      state: "sure",
      kept: ["A0", "A1", "A2", "A3"],
    });
  });

  it("RF-LP-21: another thing under the same code is asked about; yes, and it is loaded", () => {
    const other = changed((row, at) => (at === 2 ? [row[0], "Escalera de aluminio", row[2]] : row));
    const { sheet, asks } = talk(other, { inForce: before }, ["Sí, antes se llamaba «Pinza universal»"]);
    expect(asks).toHaveLength(1);
    expect(sheet.products.find(({ code }) => code === "A1")?.name).toBe("Escalera de aluminio");
  });
});

describe("the same product with another code (RF-LP-09)", () => {
  const recoded = changed((row, at) => (at <= 2 ? [`N${at}`, row[1] as string, row[2]] : row));

  it("RF-LP-09: yes: it is compared with the one it was, and told to whoever saves it", () => {
    const { sheet, asks } = talk(recoded, { inForce: before }, ["Sí, cambió el código"]);
    expect(asks).toEqual(["¿Son los mismos productos de antes, con otro código?"]);
    expect(sheet).toMatchObject({
      ...{ state: "sure", gone: [] },
      recoded: [
        { from: "A0", to: "N1" },
        { from: "A1", to: "N2" },
      ],
    });
    const dear = recoded.map((row, at) => (at === 1 ? [row[0], row[1], 9999] : row)) as Cells;
    expect(talk(dear, { inForce: before }, ["Sí, cambió el código"]).sheet.causeKinds).toEqual(["jump"]);
  });

  it("RF-LP-09: no: they are new ones, and the others are gone", () => {
    expect(questionOf(readAsking(recoded, { inForce: before })).hint).toBe("«A0 → N1», «A1 → N2»");
    const { sheet } = talk(recoded, { inForce: before }, ["No, son productos nuevos"]);
    expect(sheet).toMatchObject({ state: "sure", recoded: [], gone: [{ code: "A0" }, { code: "A1" }] });
  });

  it("RF-LP-09: a name that two have says nothing", () => {
    const twice = [...recoded, ["Z1", names[0] as string, 100], ["Z2", names[1] as string, 130]] as Cells;
    expect(readAsking(twice, { inForce: before }).causeKinds).toEqual([]);
  });
});

it("RF-LP-21: another pack is asked about: it changes what each one costs", () => {
  const withPack = (units: number): Cells =>
    rows.map((row, at) => [...row, at ? (at === 3 ? units : 12) : "Bulto"]);
  const fields = { unitsPerPack: "Bulto" };
  const inForce = inForceOfProducts(readAsking(withPack(12), { fields }).products);
  const sheet = readAsking(withPack(120), { fields, inForce });
  expect(questionOf(sheet).ask).toBe("¿Ahora el bulto de este producto trae otra cantidad?");
  expect(talk(withPack(120), { fields, inForce }, ["Sí, el bulto cambió"]).sheet.state).toBe("sure");
  const kept = talk(withPack(120), { fields, inForce }, ["está mal en la planilla"]).sheet;
  expect([kept.kept, pricesOf(kept)["A2"]]).toEqual([["A2"], undefined]);
});
