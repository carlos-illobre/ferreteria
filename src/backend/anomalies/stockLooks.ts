// CU-08, CU-11, CU-13: how the anomalies of the stock show (RF-IN-02, RF-IN-05, RF-CO-08). A count difference and
// a provisional product with a suggested one are resolved in one tap (RF-AN-02).
import * as v from "valibot";
import type { AnomalyType } from "@shared/anomalies/types";
import { percent, quantity } from "./anomalyFigures";
import { compare, parsed, productPath, reviewOnly, type Look, type ProductFacts } from "./anomalyLook";

const negativeSchema = v.object({ productId: v.string(), stockMilli: v.number() });
export const countSchema = v.object({
  productId: v.string(),
  stockMilli: v.number(),
  countedMilli: v.number(),
});
// CU-13 opens it with the product it made and, if one looks like it, the listed product suggested.
export const provisionalSchema = v.object({
  productId: v.string(),
  suggestedId: v.nullish(v.string()),
  similarity: v.nullish(v.number()),
});

export const LINK = "Vincular con el sugerido";
// RF-AN-02: the provisional product joins the one picked in the product finder.
export const CHOOSE = "Elegir otro";
// RF-AN-02, RF-IN-13: the product goes first among Inventario's suggestions.
export const RECOUNT = "Volver a contar";

const negativeStock: Look = ({ subject, data, products }) => {
  const look = { kind: "count", title: "Quedó stock en negativo", alt: "Ver el producto" } as const;
  const facts = parsed(negativeSchema, data);
  if (!facts) return reviewOnly({ ...look, what: subject, origin: "/catalog" });
  const unit = products.get(facts.productId)?.unit ?? null;
  return reviewOnly({
    ...look,
    what: `${subject} · ${quantity(facts.stockMilli, unit)}`,
    origin: productPath(facts.productId),
  });
};

const countNote = (differenceMilli: number, text: string): string =>
  differenceMilli < 0
    ? `Faltan ${text}. Puede ser una venta que no se cargó o una rotura.`
    : `Sobran ${text}. Puede ser una compra que no se cargó.`;

const countDifference: Look = ({ subject, data, products }) => {
  const facts = parsed(countSchema, data);
  const look = {
    kind: "count",
    title: "El conteo no coincide",
    what: subject,
    alt: RECOUNT,
    origin: "/count",
  } as const;
  if (!facts) return { ...look, detail: null, fix: "Quedarse con lo contado" };
  const unit = products.get(facts.productId)?.unit ?? null;
  const difference = facts.countedMilli - facts.stockMilli;
  return {
    ...look,
    detail: compare(
      ["Según el sistema", quantity(facts.stockMilli, unit)],
      ["Contado", quantity(facts.countedMilli, unit)],
      countNote(difference, quantity(Math.abs(difference), unit, true)),
    ),
    fix: "Quedarse con lo contado",
  };
};

const PROVISIONAL_NOTE =
  "Vino en un remito y no estaba en ninguna lista. Elegí el producto de la lista que corresponde:";

const matchDetail = (suggested: ProductFacts, similarity: number | null | undefined): string =>
  [suggested.supplier, suggested.code, similarity ? `parecido al ${percent(similarity)}` : null]
    .filter(Boolean)
    .join(" · ");

const provisionalProduct: Look = ({ subject, data, products }) => {
  const look = { kind: "provisional", title: "Producto provisorio para vincular", what: subject } as const;
  const facts = parsed(provisionalSchema, data);
  if (!facts) return reviewOnly({ ...look, alt: "Ver el producto", origin: "/catalog" });
  const suggested = products.get(facts.suggestedId ?? "");
  if (!suggested)
    return reviewOnly({ ...look, alt: "Ver el producto", origin: productPath(facts.productId) });
  return {
    ...look,
    detail: {
      type: "match",
      note: PROVISIONAL_NOTE,
      name: suggested.name,
      detail: matchDetail(suggested, facts.similarity),
    },
    fix: LINK,
    alt: CHOOSE,
    origin: "/catalog",
  };
};

export const stockLooks = {
  negativeStock,
  countDifference,
  provisionalProduct,
} satisfies Partial<Record<AnomalyType, Look>>;
