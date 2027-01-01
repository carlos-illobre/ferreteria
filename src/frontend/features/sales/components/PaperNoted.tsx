// CU-10 RF-VE-16 RF-VE-17 RF-GE-09
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, Pill, useViewport } from "@modules/ui-kit/client/ui/index";
import type { NotebookLine, NotebookOption } from "@shared/sales/types";
import type { Paper, PaperLine } from "../createPaper";
import { offeredProducts } from "../offeredProducts";
import { confirmProduct, pickProduct } from "../paperActions";
import { Written } from "./Written";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./PaperNoted.module.css";

export interface PaperNotedProps {
  paper: Paper;
  saleId: number;
  line: PaperLine;
  page: NotebookLine;
  // Read again after a cut, and not surely another one (RF-GE-09).
  mayRepeat: boolean;
}

// How its product was chosen, until a person picks or confirms one.
const Mark = ({ paper, saleId, line }: Omit<PaperNotedProps, "page" | "mayRepeat">): JSX.Element | null => {
  if (line.match === "remembered")
    return (
      <Pill size="sm" tone="outline">
        Como la vez pasada
      </Pill>
    );
  if (line.match === null) return null;
  return (
    <>
      <Pill size="sm" tone="outline">
        Para revisar
      </Pill>
      <Button
        variant="plain"
        size="sm"
        icon="check"
        label={`Está bien: ${line.product}`}
        onClick={() => confirmProduct(paper, [saleId, line.id])}
      >
        Está bien
      </Button>
    </>
  );
};

interface OptionProps {
  option: NotebookOption;
  isMarked: boolean;
  onPick: (event: Event) => void;
}

const Option = ({ option, isMarked, onPick }: OptionProps): JSX.Element => (
  <button
    type="button"
    data-mark=""
    class={`${styles.option} ${isMarked ? styles.isMarked : ""}`}
    onClick={onPick}
  >
    <span class={styles.name}>{option.name}</span>
    <span class={styles.facts}>
      {[option.brand, option.supplier].filter(Boolean).join(" · ")}
      {option.isDiscontinued && <Pill tone="urgent">Discontinuado</Pill>}
    </span>
    {option.price !== null && <span class={`${text.num} ${styles.price}`}>{formatMoney(option.price)}</span>}
  </button>
);

const Options = ({
  paper,
  saleId,
  line,
}: Omit<PaperNotedProps, "page" | "mayRepeat">): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const offered = offeredProducts(line);
  if (!offered.length) return null;
  const marked = paper.marked.value;
  // On the computer the cursor goes to the box of the line, where Tab goes on from: the row picked is no longer there.
  const pick = (option: NotebookOption, event: Event): void => {
    const box = (event.currentTarget as HTMLElement).closest(`.${styles.noted}`)?.parentElement;
    if (!isPhone) box?.querySelector("input")?.focus();
    pickProduct(paper, [saleId, line.id], option);
  };
  return (
    <div class={styles.options} role="group" aria-label={`Parecidos a «${line.page?.product}»`}>
      {offered.map((option, at) => (
        <Option
          key={option.id}
          option={option}
          isMarked={marked?.lineId === line.id && marked.at === at}
          onPick={(event) => pick(option, event)}
        />
      ))}
    </div>
  );
};

// Under a line read from the page: how it was written there, to compare; how its product was chosen; and, with none, the ones
// like it, to pick with one tap.
export const PaperNoted = ({ page, mayRepeat, ...line }: PaperNotedProps): JSX.Element => (
  <div class={styles.noted}>
    <span class={styles.written}>
      En el cuaderno: <Written line={page.written} />
    </span>
    {mayRepeat && (
      <Pill size="sm" tone="urgent">
        Puede estar repetida
      </Pill>
    )}
    <Mark {...line} />
    <Options {...line} />
  </div>
);
