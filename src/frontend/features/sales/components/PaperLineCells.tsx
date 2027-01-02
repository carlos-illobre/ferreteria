// CU-10 RF-VE-05 RF-VE-16
import type { ComponentChildren, JSX } from "preact";
import { Input } from "@modules/ui-kit/client/ui/index";
import type { Paper, PaperLine } from "../createPaper";
import { offeredProducts } from "../offeredProducts";
import { pickProduct, setLine, typeProduct } from "../paperActions";
import { soldUnitNow } from "../soldUnitNow";
import { PaperProduct } from "./PaperProduct";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./PaperDialog.module.css";

export interface PaperLineCellsProps {
  paper: Paper;
  saleId: number;
  line: PaperLine;
  // On the phone, the line's buttons go next to the product, and how the page said it, under it.
  buttons?: ComponentChildren;
  noted?: ComponentChildren;
}

interface LineProductProps {
  paper: Paper;
  ids: [number, number];
  line: PaperLine;
}

const LineProduct = ({ paper, ids, line }: LineProductProps): JSX.Element => (
  <PaperProduct
    product={line.product}
    isPicked={line.productId !== null}
    offered={offeredProducts(line)}
    onType={(product) => typeProduct(paper, ids, product)}
    onPick={(product) => pickProduct(paper, ids, product)}
    onMark={(at) => {
      paper.marked.value = at === null ? null : { lineId: line.id, at };
    }}
  />
);

// The product (picked from the list), the quantity and the price noted on paper, by the unit it is sold by (RF-VE-18). A product
// without its price is marked.
export const PaperLineCells = ({ paper, saleId, line, buttons, noted }: PaperLineCellsProps): JSX.Element => {
  const ids: [number, number] = [saleId, line.id];
  const set = (patch: Partial<PaperLine>): void => setLine(paper, ids, patch);
  const unit = soldUnitNow(line.productId);
  const isMissing = line.product.trim() !== "" && !line.price;
  return (
    <>
      <div class={styles.product}>
        <LineProduct paper={paper} ids={ids} line={line} />
        {buttons}
      </div>
      {noted}
      <Input
        value={line.quantity}
        label="Cantidad"
        maxLength={textLimits.number}
        placeholder="Cant."
        isNumeric
        inputMode="decimal"
        suffix={unit ?? undefined}
        onInput={(quantity) => set({ quantity })}
      />
      <Input
        value={line.price}
        label="Precio anotado por unidad"
        maxLength={textLimits.number}
        placeholder={line.isUnread ? "No se leyó" : "c/u"}
        affix="$"
        isNumeric
        inputMode="numeric"
        groupClass={isMissing ? styles.err : undefined}
        onInput={(price) => set({ price })}
      />
    </>
  );
};
