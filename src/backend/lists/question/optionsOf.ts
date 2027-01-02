// CU-04 RF-LP-21: the options of a question: the amounts that are in the product's row, what each reading says, or what is needed and
// what is not. None is preselected, nor says which one the recipes read.
import type { QuestionOption } from "@shared/lists/sheetPathTypes";
import type { ProductDatum } from "../parsedList";
import type { Cause, CauseCase, Choice } from "../settle/causeTypes";
import { columnsFor } from "../settle/amountColumns";
import { titleOver } from "../settle/cellChoice";
import { moneyText } from "../settle/datumText";
import type { SeenCell } from "../seen/seenBook";
import type { Settling } from "../settle/settling";

export interface Option {
  option: QuestionOption;
  choice: Choice;
}

export type OptionsOf = (settling: Settling, cause: Cause, shown: CauseCase) => Option[];

const said = (id: string, text: string, choice: Choice): Option => ({
  option: { id, text, note: null, isMoney: false },
  choice,
});

// The datum a question is about, when a cell may be its answer.
const pointedAt = ({ datum, kind }: Cause): ProductDatum | null => {
  if (kind === "newPrice") return "price";
  return datum === "product" ? null : datum;
};

// The cells of its row that may be it, from 0.
export const columnsOfCause = (settling: Settling, cause: Cause, { code }: CauseCase): number[] => {
  const [datum, product] = [pointedAt(cause), settling.products.get(code ?? "")];
  return datum && product ? columnsFor(settling, product, datum) : [];
};

const cellOption = (title: string | null, { column, text }: SeenCell, isMoney: boolean): Option => ({
  option: {
    ...{ id: `cell-${column}`, text: isMoney && !text.includes("$") ? `$ ${text}` : text, isMoney },
    note: title === null ? "Columna sin título" : `Columna «${title}»`,
  },
  choice: { kind: "cell", title, column },
});

// The cells of its row with one number: as they are seen, with their title.
const cellOptions: OptionsOf = (settling, cause, shown) => {
  const { tab } = shown;
  const row = shown.row as number;
  const columns = new Set(columnsOfCause(settling, cause, shown));
  const isMoney = ["price", "offer"].includes(pointedAt(cause) as string);
  return (settling.seen.rowAt(tab, row) ?? [])
    .filter(({ column }) => columns.has(column))
    .map((cell) => cellOption(titleOver(settling, { tab, row, column: cell.column }), cell, isMoney));
};

const none = said("none", "No tiene", { kind: "none" });

const faultOptionsOf: Partial<Record<ProductDatum, OptionsOf>> = {
  ...{ price: cellOptions, vat: cellOptions, pack: cellOptions },
  offer: (...given) => [...cellOptions(...given), none],
  unit: () => [
    said("one", "Sí, de una sola", { kind: "first" }),
    said("several", "No, es de varias", { kind: "leave" }),
  ],
};

const onlyNone: OptionsOf = () => [none];

const faultOptions: OptionsOf = (settling, cause, shown) =>
  (faultOptionsOf[cause.datum as ProductDatum] ?? onlyNone)(settling, cause, shown);

const notProduct = said("not-product", "No es un producto", { kind: "leave" });

const reading = (id: "first" | "second", text: string, isMoney: boolean): Option => ({
  option: { id, text, note: null, isMoney },
  choice: { kind: id },
});

const readings: OptionsOf = (_, { datum }, { first = "", second = "" }) => [
  reading("first", first, datum === "price"),
  reading("second", second, datum === "price"),
];

// Only one of the two found it.
const foundByOne: OptionsOf = (_, __, { second, nowE4 }) => {
  const price = second ?? moneyText(nowE4 as number);
  const id = second === undefined ? "first" : "second";
  return [reading(id, `Es un producto y cuesta ${price}`, true), notProduct];
};

const differenceOptions: OptionsOf = (settling, cause, shown) => {
  if (cause.datum === "price") return cellOptions(settling, cause, shown);
  return (cause.datum === "product" ? foundByOne : readings)(settling, cause, shown);
};

const repeatedOptions: OptionsOf = (_, __, { first = "", second = "" }) => [
  {
    option: { id: "first", text: first, note: "El de más arriba", isMoney: true },
    choice: { kind: "first" },
  },
  {
    option: { id: "second", text: second, note: "El de más abajo", isMoney: true },
    choice: { kind: "second" },
  },
];

const wrongInSheet = said("no", "No, está mal en la planilla", { kind: "leave" });

const jumpOptionsOf: Partial<Record<ProductDatum, OptionsOf>> = {
  vat: () => [said("yes", "Sí, el IVA cambió", { kind: "first" }), wrongInSheet],
  pack: () => [said("yes", "Sí, el bulto cambió", { kind: "first" }), wrongInSheet],
  offer: (_, __, { first }) => [
    said("yes", `Sí, es ${first}`, { kind: "first" }),
    said("no", "No: sin la oferta", { kind: "none" }),
  ],
};

const stays = "Queda «sin actualizar» hasta la próxima lista";

// Two amounts to choose from say nothing of which one is right; from what to what, they do.
const jumpedPrice: OptionsOf = (_, __, { beforeE4, nowE4 }) => [
  said("yes", `Sí, vale ${moneyText(nowE4 as number)}`, { kind: "first" }),
  {
    option: {
      ...{ id: "no", text: `No: que siga con ${moneyText(beforeE4 as number)}`, note: stays, isMoney: false },
    },
    choice: { kind: "leave" },
  },
];

const jumpOptions: OptionsOf = (settling, cause, shown) =>
  (jumpOptionsOf[cause.datum as ProductDatum] ?? jumpedPrice)(settling, cause, shown);

const renamedOptions: OptionsOf = (_, __, { first }) => [
  said("yes", `Sí, antes se llamaba «${first}»`, { kind: "first" }),
  said("no", "No: que siga como estaba", { kind: "leave" }),
];

const two =
  (yes: [string, Choice], no: [string, Choice]): OptionsOf =>
  () => [said("yes", ...yes), said("no", ...no)];

const notNeeded: Choice = { kind: "notNeeded" };
const redo: Choice = { kind: "redo" };
const refuse: Choice = { kind: "refuse" };
const vatOptions = two(
  ["Sí, con IVA", { kind: "vat", isWithVat: true }],
  ["No, sin IVA", { kind: "vat", isWithVat: false }],
);

export const optionsOf: Record<Cause["kind"], OptionsOf> = {
  ...{ newPrice: cellOptions, odd: cellOptions, unseen: cellOptions, slide: jumpOptions },
  ...{ newVat: vatOptions, vat: vatOptions, jump: jumpOptions, fault: faultOptions },
  newPack: two(["De cada unidad", { kind: "per", of: "unit" }], ["Del bulto", { kind: "per", of: "pack" }]),
  ...{ difference: differenceOptions, repeated: repeatedOptions },
  currency: two(["Sí, en pesos", notNeeded], ["No, en otra moneda", redo]),
  sheet: two(
    ["No, lo que pagamos está en otra hoja", notNeeded],
    ["Sí, tiene productos o precios que faltan", redo],
  ),
  columns: two(["No, ninguna hace falta", notNeeded], ["Sí, alguna hace falta", redo]),
  titles: two(["Sí, las mismas", notNeeded], ["No, son otras", redo]),
  rows: two(["No, son títulos o notas", notNeeded], ["Sí, son productos", redo]),
  note: two(["No, o ya están calculados así", notNeeded], ["Sí, cambia lo que pagamos", redo]),
  renamed: renamedOptions,
  recoded: two(["Sí, cambió el código", { kind: "yes" }], ["No, son productos nuevos", notNeeded]),
  mark: two(
    ["Sí, en pesos y de cada uno", { kind: "first" }],
    ["No: que sigan con el precio de ahora", { kind: "leave" }],
  ),
  gone: two(["Sí, ya no los vende", { kind: "yes" }], ["No, falta una parte de la lista", refuse]),
  down: two(["Sí, es la nueva", { kind: "yes" }], ["No, es otra lista", refuse]),
  // Never asked: nobody can see those rows.
  lost: onlyNone,
};
