// CU-10 RF-VE-05
import type { JSX } from "preact";
import { Icon, useViewport } from "@modules/ui-kit/client/ui/index";
import type { Paper, PaperLine, PaperSale } from "../createPaper";
import { addLine, removeLine, removeSale } from "../paperActions";
import { PaperLineCells } from "./PaperLineCells";
import { PaperSelects } from "./PaperSelects";
import { paperSaleId } from "../paperCheck";
import styles from "./PaperDialog.module.css";

export interface PaperSaleBoxProps {
  paper: Paper;
  sale: PaperSale;
  problems: string[];
}

const X = ({
  label,
  icon = "x",
  onClick,
}: {
  label: string;
  icon?: "x" | "plus";
  onClick: () => void;
}): JSX.Element => (
  <button type="button" class={styles.x} aria-label={label} data-tip={label} onClick={onClick}>
    <Icon name={icon} size="s" />
  </button>
);

const SubRow = ({ paper, sale, line }: { paper: Paper; sale: PaperSale; line: PaperLine }): JSX.Element => {
  const remove = <X label="Quitar el producto" onClick={() => removeLine(paper, [sale.id, line.id])} />;
  const isPhone = useViewport().isPhone.value;
  return (
    <div class={`${styles.row} ${styles.sub}`}>
      <PaperLineCells paper={paper} saleId={sale.id} line={line} buttons={isPhone && remove} />
      <span class={styles.same}>↳ Misma venta</span>
      {!isPhone && remove}
    </div>
  );
};

// «Falta el precio · para cuenta corriente, elegí el cliente».
const Problems = ({ problems }: { problems: string[] }): JSX.Element | null => {
  if (!problems.length) return null;
  const text = problems.join(" · ");
  return <span class={styles.msg}>{`${text.charAt(0).toUpperCase()}${text.slice(1)}`}</span>;
};

// One paper sale: its products (one per line, «↳ Misma venta»), how it was paid, the customer and the
// invoice, and what it lacks.
export const PaperSaleBox = ({ paper, sale, problems }: PaperSaleBoxProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const [first, ...rest] = sale.lines;
  const buttons = (
    <>
      <X label="Otro producto en esta venta" icon="plus" onClick={() => addLine(paper, sale.id)} />
      <X label="Quitar la venta" onClick={() => removeSale(paper, sale.id)} />
    </>
  );
  return (
    <div id={paperSaleId(sale)} class={`${styles.sale} ${sale.isRead ? styles.isRead : ""}`}>
      <div class={styles.row}>
        {first && <PaperLineCells paper={paper} saleId={sale.id} line={first} buttons={isPhone && buttons} />}
        <PaperSelects
          paper={paper}
          sale={sale}
          isCustomerWrong={problems.some((problem) => problem.includes("cuenta"))}
        />
        {!isPhone && buttons}
      </div>
      {rest.map((line) => (
        <SubRow key={line.id} paper={paper} sale={sale} line={line} />
      ))}
      <Problems problems={problems} />
    </div>
  );
};
