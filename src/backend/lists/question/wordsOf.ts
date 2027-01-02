// CU-04 RF-LP-21: what each cause asks, in the words of whoever works at the counter.
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import type { Cause } from "../settle/causeTypes";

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
const askOf = ({ datum }: Cause): string => (datum && faultAsks[datum]) ?? "¿Cuál de los dos es el correcto?";

const mostTitles = 6;
const listOf = (titles: string[]): string => titles.map((title) => `«${title}»`).join(", ");

type Words = (cause: Cause) => CauseWords;
const byProduct: Words = (cause) => ({ ask: askOf(cause), why: cause.reason, other: none });

const byChange: Words = (cause) => ({
  ...byProduct(cause),
  ask: jumpAsks[cause.datum as keyof typeof jumpAsks] ?? askOf(cause),
});

const words: Record<Cause["kind"], Words> = {
  newPrice: () => ({ ask: howMuch, why: always, other: none }),
  newVat: () => ({ ask: "¿Los precios de esta lista incluyen IVA?", why: always }),
  newPack: () => ({
    ask: "El precio de la planilla, ¿es de cada unidad o del bulto?",
    why: always,
    other: none,
  }),
  ...{ fault: byProduct, odd: byProduct, unseen: byProduct, difference: byProduct },
  ...{ slide: byProduct, jump: byChange },
  repeated: ({ reason, cases }) => ({
    ...{ ask: `El código ${cases[0]?.code} está dos veces. ¿Cuál de los dos vale?`, why: reason },
    other: none,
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
  note: ({ reason }) => ({ ask: "¿Esta nota cambia los precios de la lista?", why: reason }),
  renamed: ({ reason }) => ({
    ask: "¿Este código sigue siendo el mismo producto?",
    why: reason,
    other: none,
  }),
  recoded: ({ reason, titles }) => ({
    ...{ ask: "¿Son los mismos productos de antes, con otro código?", why: reason },
    hint: listOf(titles.slice(0, mostTitles)),
  }),
  mark: ({ reason }) => ({
    ...{ ask: "El precio de este producto, ¿está en pesos y es de cada uno?", why: reason, other: none },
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

export const wordsOf = (cause: Cause): CauseWords => words[cause.kind](cause);
