// CU-10 RF-VE-16 RF-VE-17 RF-GE-09
import type { JSX } from "preact";
import { Pill, useViewport } from "@modules/ui-kit/client/ui/index";
import { AlikeCheck } from "@domain/Alike/AlikeCheck";
import { type AlikeOption, AlikeOptions } from "@domain/Alike/AlikeOptions";
import type { NotebookLine } from "@shared/sales/types";
import type { Paper, PaperLine } from "../createPaper";
import { offeredProducts } from "../offeredProducts";
import { confirmProduct, pickProduct } from "../paperActions";
import { Written } from "./Written";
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
  return <AlikeCheck product={line.product} onConfirm={() => confirmProduct(paper, [saleId, line.id])} />;
};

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
  const pick = (option: AlikeOption, event: Event): void => {
    const box = (event.currentTarget as HTMLElement).closest(`.${styles.noted}`)?.parentElement;
    if (!isPhone) box?.querySelector("input")?.focus();
    pickProduct(paper, [saleId, line.id], option);
  };
  return (
    <AlikeOptions
      written={String(line.page?.product)}
      options={offered.map(({ brand, supplier, ...option }) => ({ ...option, facts: [brand, supplier] }))}
      marked={marked?.lineId === line.id ? marked.at : undefined}
      class={styles.options}
      onPick={pick}
    />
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
