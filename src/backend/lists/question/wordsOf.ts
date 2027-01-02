// CU-04 RF-LP-21: what each cause asks, in the words of whoever works at the counter.
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { moneyText } from "../settle/datumText";
import type { Cause, CauseCase } from "../settle/causeTypes";

export interface CauseWords {
  ask: string;
  hint?: string;
  why: string;
  // «Ninguno de estos», and an example of what to tell; without it, the options are all there is.
  other?: { label: string; example: string };
}

const none = { label: "Ninguno de estos", example: "Por ejemplo: «el precio está en la otra hoja»." };
const howMuch = "¿Cuánto cuesta este producto según la planilla?";
const always = "Es lo que decide todos los precios: con un formato nuevo lo preguntamos siempre.";

const faultAsks: Partial<Record<NonNullable<Cause["datum"]>, string>> = {
  price: howMuch,
  vat: "¿Qué IVA tiene este producto según la planilla?",
  pack: "¿Cuántas unidades trae el bulto de este producto según la planilla?",
  offer: "¿Cuál es el precio de oferta de este producto según la planilla?",
  unit: "El precio de este producto, ¿es de una sola unidad?",
};
const jumpAsks: typeof faultAsks = {
  offer: "¿La oferta de este producto está bien?",
  pack: "¿Ahora el bulto de este producto trae otra cantidad?",
};
const shortListOf = (titles: string[]): string => {
  const rest = titles.length - mostTitles;
  return `${listOf(titles.slice(0, mostTitles))}${rest > 0 ? ` y ${formatThousands(rest)} más` : ""}`;
};

const askOf = ({ datum }: Cause): string => (datum && faultAsks[datum]) ?? "¿Cuál de los dos es el correcto?";

const mostTitles = 6;
const listOf = (titles: string[]): string => titles.map((title) => `«${title}»`).join(", ");

// What happens with a product none of whose values is right, before telling it.
const untold = ({ cases }: Cause, { beforeE4 }: CauseCase): string => {
  if (beforeE4 === null) return "Este producto nuevo no se carga.";
  return cases.length > 1
    ? "Estos productos siguen con su precio de antes, «sin actualizar»."
    : `Este producto sigue con ${moneyText(beforeE4)}, «sin actualizar».`;
};
const noneOf = (cause: Cause, shown: CauseCase): CauseWords["other"] & object => ({
  label: none.label,
  example: `${untold(cause, shown)} ${none.example}`,
});
const learnt = { ...none, example: `La planilla se vuelve a leer con lo que cuentes. ${none.example}` };

type Words = (cause: Cause, shown: CauseCase) => CauseWords;
const byProduct: Words = (cause, shown) => ({
  ...{ ask: askOf(cause), why: cause.reason, other: noneOf(cause, shown) },
});

const priceChange: Words = ({ reason }, { beforeE4, nowE4 }) => ({
  ask: `El precio pasó de ${moneyText(beforeE4 as number)} a ${moneyText(nowE4 as number)}. ¿Está bien?`,
  why: reason,
});
const byChange: Words = (cause, shown) => {
  if (cause.datum === "price") return priceChange(cause, shown);
  return { ...byProduct(cause, shown), ask: jumpAsks[cause.datum as keyof typeof jumpAsks] ?? askOf(cause) };
};

const words: Record<Cause["kind"], Words> = {
  newPrice: () => ({ ask: howMuch, why: always, other: learnt }),
  newVat: () => ({ ask: "¿Los precios de esta lista incluyen IVA?", why: always }),
  newPack: () => ({
    ask: "El precio de la planilla, ¿es de cada unidad o del bulto?",
    why: always,
    other: learnt,
  }),
  ...{ fault: byProduct, odd: byProduct, unseen: byProduct, difference: byProduct },
  ...{ slide: byChange, jump: byChange },
  repeated: (cause, shown) => ({
    ...{ ask: `El código ${shown.code} está dos veces. ¿Cuál de los dos vale?`, why: cause.reason },
    other: noneOf(cause, shown),
  }),
  currency: ({ reason }) => ({ ask: "¿Los precios de esta lista están en pesos?", why: reason }),
  sheet: ({ reason, titles }) => ({
    ask: `¿Hace falta algo de la hoja ${listOf(titles)}?`,
    why: reason,
  }),
  columns: ({ reason, titles }) => ({
    ...{ ask: "¿Alguna de estas columnas cambia lo que pagamos?", hint: listOf(titles), why: reason },
  }),
  titles: ({ reason }) => ({ ask: "¿Lo que sigue a esta fila tiene las mismas columnas?", why: reason }),
  rows: ({ reason }) => ({ ask: "¿Estas filas son productos?", why: reason }),
  note: ({ reason, titles }) => ({
    ...{ ask: "¿Alguno de estos textos de la planilla cambia lo que pagamos?", why: reason },
    hint: shortListOf(titles),
  }),
  renamed: (cause, shown) => ({
    ...{ ask: "¿Este código sigue siendo el mismo producto?", why: cause.reason },
    other: noneOf(cause, shown),
  }),
  recoded: ({ reason, titles }) => ({
    ...{ ask: "¿Son los mismos productos de antes, con otro código?", why: reason },
    hint: shortListOf(titles),
  }),
  mark: (cause, shown) => ({
    ...{ ask: "El precio de este producto, ¿está en pesos y es de cada uno?", why: cause.reason },
    other: noneOf(cause, shown),
  }),
  vat: ({ reason }) => ({ ask: "¿Los precios de esta lista incluyen IVA?", why: reason }),
  gone: ({ reason, cases }) => ({
    ask: `Faltan ${formatThousands(cases.length)} productos. ¿El proveedor ya no los vende?`,
    why: reason,
  }),
  down: ({ reason }) => ({ ask: "Casi todos los precios bajan. ¿Es la lista nueva?", why: reason }),
  // Never asked.
  lost: byProduct,
};

export const wordsOf = (cause: Cause, shown: CauseCase): CauseWords => words[cause.kind](cause, shown);
