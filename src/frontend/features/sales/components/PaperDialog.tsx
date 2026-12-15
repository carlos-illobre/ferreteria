// CU-10 RF-VE-05
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Icon, Overlay, useViewport } from "@lib/ui/index";
import { today } from "@domain/mocks/today";
import { createPaper, type Paper } from "../createPaper";
import { daysBefore } from "../daysBefore";
import { addSale } from "../paperActions";
import { paperCheck } from "../paperCheck";
import { savePaper } from "../salesActions";
import { useSales } from "../useSales";
import { PaperFoot } from "./PaperFoot";
import { PaperPhoto } from "./PaperPhoto";
import { PaperSaleBox } from "./PaperSaleBox";
import { PaperTop } from "./PaperTop";
import dialog from "./SalesDialog.module.css";
import styles from "./PaperDialog.module.css";

const Head = (): JSX.Element => (
  <div class={styles.head}>
    <span>Producto</span>
    <span class={styles.r}>Cant.</span>
    <span class={styles.r}>Precio c/u</span>
    <span>Cómo pagó</span>
    <span>Cliente</span>
    <span>Factura</span>
    <span />
    <span />
  </div>
);

// A new sale's product field takes the cursor.
const addAndFocus = (paper: Paper, box: HTMLElement): void => {
  addSale(paper);
  requestAnimationFrame(() =>
    box.querySelector<HTMLInputElement>(`.${styles.sale}:last-child input`)?.focus(),
  );
};

// RF-VE-05: every sale noted on paper on one day, in one sheet; the photo of the notebook page fills it
// and what was not read clearly stays marked to fix (sales.html lateSale).
export const PaperDialog = (): JSX.Element => {
  const sales = useSales();
  const [paper] = useState(() => createPaper(daysBefore(today, 1)));
  const check = paperCheck(paper.sales.value, sales.data.customers);
  const close = (): void => void (sales.layer.value = null);
  const save = (): void => {
    close();
    savePaper(check.count, paper.date.value);
  };
  const foot = <PaperFoot check={check} onSave={save} onClose={close} />;
  return (
    <Overlay title="Cargar ventas en papel" icon="calendar-clock" width={1180} foot={foot} onClose={close}>
      <div class={dialog.stack}>
        <PaperTop paper={paper} />
        <PaperPhoto paper={paper} />
        {!useViewport().isPhone.value && <Head />}
        <div class={styles.rows}>
          {paper.sales.value.map((sale) => (
            <PaperSaleBox
              key={sale.id}
              paper={paper}
              sale={sale}
              problems={check.problems.get(sale.id) ?? []}
            />
          ))}
        </div>
        <div class={styles.more}>
          <Button
            variant="plain"
            onClick={(event) =>
              addAndFocus(
                paper,
                (event.currentTarget as HTMLElement).closest("[role=dialog]") ?? document.body,
              )
            }
          >
            <Icon name="plus" size="s" />
            Sumar otra venta
          </Button>
        </div>
      </div>
    </Overlay>
  );
};
