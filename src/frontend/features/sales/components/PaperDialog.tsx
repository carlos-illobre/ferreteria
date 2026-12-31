// CU-10 RF-VE-05
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, FormBody, FormCheck, Overlay, useViewport } from "@modules/ui-kit/client/ui/index";
import { addDays } from "@modules/es-ar/shared/addDays";
import { createPaper, type Paper } from "../createPaper";
import { addSale } from "../paperActions";
import { paperCheck } from "../paperCheck";
import { discardPaperReading, paperToSave } from "../paperReading";
import { useSales } from "../useSales";
import { PaperFoot } from "./PaperFoot";
import { PaperPhoto } from "./PaperPhoto";
import { PaperSaleBox } from "./PaperSaleBox";
import { PaperTop } from "./PaperTop";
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

const MoreSale = ({ paper }: { paper: Paper }): JSX.Element => (
  <div class={styles.more}>
    <Button
      variant="plain"
      icon="plus"
      onClick={(event) =>
        addAndFocus(paper, (event.currentTarget as HTMLElement).closest("[role=dialog]") ?? document.body)
      }
    >
      Sumar otra venta
    </Button>
  </div>
);

// RF-VE-05: every sale noted on paper on one day, in one sheet; the photo of the notebook page fills it
// and what was not read clearly stays marked to fix.
export const PaperDialog = (): JSX.Element => {
  const sales = useSales();
  const [paper] = useState(() => createPaper(addDays(sales.data.today, -1)));
  const check = paperCheck(paper.sales.value, sales.data.customers);
  const close = (): void => {
    discardPaperReading(paper);
    sales.layer.value = null;
  };
  const save = (): void => {
    sales.layer.value = null;
    sales.savePaper(paperToSave(paper));
  };
  const foot = <PaperFoot check={check} onSave={save} onClose={close} />;
  return (
    <FormCheck problems={check.stops}>
      <Overlay title="Cargar ventas en papel" icon="calendar-clock" width={1180} foot={foot} onClose={close}>
        <FormBody>
          <PaperTop paper={paper} isEmpty={check.count === 0} />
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
          <MoreSale paper={paper} />
        </FormBody>
      </Overlay>
    </FormCheck>
  );
};
