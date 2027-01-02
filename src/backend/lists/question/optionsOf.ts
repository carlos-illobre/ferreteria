// CU-04 RF-LP-21: the options of a question: the amounts that are in the product's row, what each reading says, or what is needed and
// what is not. None is preselected, nor says which one the recipes read.
import type { QuestionOption } from "@shared/lists/sheetPathTypes";
import { isAmount } from "../recipe/looksPriced";
import type { Cause, CauseCase, Choice } from "../settle/causeTypes";
import { amountAt, titleOver } from "../settle/cellChoice";
import { moneyText } from "../settle/datumText";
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

const isMoneyDatum = ({ datum, kind }: Cause): boolean =>
  kind === "newPrice" || datum === "price" || datum === "offer";

// The cells of its row with one number: as they are seen, with their title.
const cellOptions: OptionsOf = (settling, cause, { tab, row, code }) =>
  (row === null ? [] : (settling.seen.rowAt(tab, row) ?? [])).flatMap(({ column, text, isNumber }) => {
    const place = { tab, row: row as number, column };
    const isMoney = isMoneyDatum(cause);
    // «Tornillo 8 mm» is no price; «12 u.» may be how many a pack brings.
    const isOption = isNumber || (isMoney ? isAmount(text) : /^\d/.test(text));
    if (text === code || !isOption || amountAt(settling, place) === null) return [];
    const title = titleOver(settling, place);
    const option = {
      ...{ id: `cell-${column}`, text: isMoney && !text.includes("$") ? `$ ${text}` : text, isMoney },
      note: title === null ? "Columna sin título" : `Columna «${title}»`,
    };
    return [{ option, choice: { kind: "cell", title, column } }];
  });

const none = said("none", "No tiene", { kind: "none" });

const faultOptions: OptionsOf = (settling, cause, shown) => {
  if (cause.datum === "price" || cause.datum === "vat" || cause.datum === "pack")
    return cellOptions(settling, cause, shown);
  if (cause.datum === "offer") return [...cellOptions(settling, cause, shown), none];
  if (cause.datum === "unit")
    return [
      said("one", "Sí, de una sola", { kind: "first" }),
      said("several", "No, es de varias", { kind: "leave" }),
    ];
  return [none];
};

const readings: OptionsOf = (_, { datum }, { first, second, nowE4 }) => {
  const isMoney = datum === "price" || datum === "product";
  const reading = (id: "first" | "second", text: string): Option => ({
    option: { id, text, note: null, isMoney },
    choice: { kind: id },
  });
  if (datum !== "product") return [reading("first", first ?? ""), reading("second", second ?? "")];
  const isSecond = second !== undefined;
  const price = isSecond ? second : moneyText(nowE4 ?? 0);
  return [reading(isSecond ? "second" : "first", `Es un producto y cuesta ${price}`)];
};

const notProduct = said("not-product", "No es un producto", { kind: "leave" });

const differenceOptions: OptionsOf = (settling, cause, shown) => {
  if (cause.datum === "price") return cellOptions(settling, cause, shown);
  return cause.datum === "product"
    ? [...readings(settling, cause, shown), notProduct]
    : readings(settling, cause, shown);
};

const repeatedOptions: OptionsOf = (_, __, { first, second }) => [
  {
    option: { id: "first", text: first ?? "", note: "El de más arriba", isMoney: true },
    choice: { kind: "first" },
  },
  {
    option: { id: "second", text: second ?? "", note: "El de más abajo", isMoney: true },
    choice: { kind: "second" },
  },
];

const jumpOptions: OptionsOf = (settling, cause, shown) =>
  cause.datum === "vat"
    ? [
        said("yes", "Sí, el IVA cambió", { kind: "first" }),
        said("no", "No, está mal en la planilla", { kind: "leave" }),
      ]
    : cellOptions(settling, cause, shown);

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
  ...{ newPrice: cellOptions, odd: cellOptions, unseen: cellOptions, slide: cellOptions },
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
  gone: two(["Sí, ya no los vende", { kind: "yes" }], ["No, falta una parte de la lista", refuse]),
  down: two(["Sí, es la nueva", { kind: "yes" }], ["No, es otra lista", refuse]),
  lost: () => [],
};
