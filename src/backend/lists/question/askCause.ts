// CU-04 RF-LP-21 ADR-0067 §7 §8: a cause as the question the screens show, over a few of its products.
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import type { SheetQuestion } from "@shared/lists/sheetPathTypes";
import type { Cause, CauseCase, CauseKind } from "../settle/causeTypes";
import { moneyText } from "../settle/datumText";
import type { Settling } from "../settle/settling";
import type { AskedCause, AskedVariant } from "./askedCause";
import { optionsOf } from "./optionsOf";
import { pieceOf } from "./pieceOf";
import { wordsOf } from "./wordsOf";

const mostProducts = 5;
const mostChanges = 6;

const again = "Lo que elegiste antes no es lo que leímos en la planilla. Fijate bien con este otro producto.";
const unknownNote =
  "Si no sabés, le preguntamos a otra persona que importe listas. Mientras tanto siguen los precios de ahora.";

const comparing = new Set<CauseKind>(["jump", "slide", "down", "vat", "gone"]);
const changesOf = ({ kind, cases }: Cause): SheetQuestion["changes"] =>
  comparing.has(kind)
    ? cases.slice(0, mostChanges).map(({ name, beforeE4, nowE4 }) => ({
        name,
        // They compare with the list in force: it has one.
        before: moneyText(beforeE4 as number),
        now: nowE4 === null ? "No está" : moneyText(nowE4),
      }))
    : [];

// The ones over a whole sheet are not about a product.
const productOf = ({ code, name, row }: CauseCase): SheetQuestion["product"] =>
  code === null
    ? null
    : { name, note: row === null ? `Código ${code}` : `Código ${code} · fila ${formatThousands(row)}` };

const variantOf = (settling: Settling, cause: Cause, shown: CauseCase): AskedVariant => {
  const { ask, hint = null, why, other = null } = wordsOf(cause);
  const options = optionsOf[cause.kind](settling, cause, shown);
  const marked = options.flatMap(({ choice }) => (choice.kind === "cell" ? [choice.column] : []));
  const question: SheetQuestion = {
    ...{ id: "", turn: null, isBeforeImporting: !cause.kind.startsWith("new"), ask, hint, why },
    ...{ notice: cause.isAgain ? again : null, solves: cause.cases.length, product: productOf(shown) },
    ...{ hasAnotherProduct: false, changes: changesOf(cause), options: options.map(({ option }) => option) },
    ...{ canPoint: marked.length > 0, other, unknownNote, unknownBy: null },
    piece: pieceOf(settling, shown, marked),
  };
  const choices = Object.fromEntries(options.map(({ option, choice }) => [option.id, choice]));
  return { question, choices, place: { tab: shown.tab, row: shown.row } };
};

// Whether a whole sheet includes VAT, without any product to show.
const noProduct: CauseCase = {
  ...{ tab: "", row: null, rowKey: "", code: null, name: "", beforeE4: null, nowE4: null },
};

export const askCause = (settling: Settling, cause: Cause): AskedCause => {
  const { key, kind, cases, titles } = cause;
  const shown = cases.length ? cases.slice(0, mostProducts) : [noProduct];
  const variants = shown.map((one) => variantOf(settling, cause, one));
  for (const { question } of variants) question.hasAnotherProduct = variants.length > 1;
  return { key, kind, titles, rowKeys: cases.map(({ rowKey }) => rowKey), variants };
};
