// CU-10 RF-VE-05
import type { ComponentChildren, JSX } from "preact";
import { Input } from "@modules/ui-kit/client/ui/index";
import type { Paper, PaperLine } from "../createPaper";
import { setLine } from "../paperActions";
import { PaperProduct } from "./PaperProduct";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./PaperDialog.module.css";

export interface PaperLineCellsProps {
  paper: Paper;
  saleId: number;
  line: PaperLine;
  // On the phone, the line's buttons go next to the product.
  buttons?: ComponentChildren;
}

// The product (picked from the list), the quantity and the price noted on paper, by the unit. A product
// without its price is marked.
export const PaperLineCells = ({ paper, saleId, line, buttons }: PaperLineCellsProps): JSX.Element => {
  const set = (patch: Partial<PaperLine>): void => setLine(paper, [saleId, line.id], patch);
  const isMissing = line.product.trim() !== "" && !line.price;
  return (
    <>
      <div class={styles.product}>
        <PaperProduct
          product={line.product}
          isPicked={line.productId !== null}
          onType={(product) => set({ product, productId: null })}
          onPick={({ id, name }) => set({ product: name, productId: id })}
        />
        {buttons}
      </div>
      <Input
        value={line.quantity}
        label="Cantidad"
        maxLength={textLimits.number}
        placeholder="Cant."
        isNumeric
        inputMode="decimal"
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
