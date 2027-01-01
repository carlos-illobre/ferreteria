// CU-10 RF-VE-05, ADR-0034 §9
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Button, FormBody, FormCheck, Overlay, useViewport } from "@modules/ui-kit/client/ui/index";
import { addDays } from "@modules/es-ar/shared/addDays";
import { createPaper, type Paper } from "../createPaper";
import { addSale } from "../paperActions";
import { paperCheck, type PaperCheck } from "../paperCheck";
import { discardPaperReading, leavePaper } from "../paperReading";
import { paperToSave } from "../paperToSave";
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

// The sales; the ones of the page being read cannot be changed until it ends.
const Rows = ({ paper, check }: { paper: Paper; check: PaperCheck }): JSX.Element => {
  const isReading = paper.photo.value === "reading";
  const locked = new Set(isReading ? paper.seen.value.map(({ id }) => id) : []);
  return (
    <div class={styles.rows}>
      {paper.sales.value.map((sale) => (
        <PaperSaleBox
          key={sale.id}
          paper={paper}
          sale={sale}
          isLocked={locked.has(sale.id)}
          problems={check.problems.get(sale.id) ?? []}
        />
      ))}
    </div>
  );
};

// RF-VE-05: every sale noted on paper on one day, in one sheet; the photo of the notebook page fills it
// as it is read, and what was not read clearly stays marked to fix.
export const PaperDialog = (): JSX.Element => {
  const sales = useSales();
  const [paper] = useState(() => createPaper(addDays(sales.data.today, -1)));
  // However it closes, a page still being read is not for it.
  useEffect(() => () => leavePaper(paper), [paper]);
  const isReading = paper.photo.value === "reading";
  const check = paperCheck(paper.sales.value, sales.data.customers);
  const close = (): void => {
    discardPaperReading(paper);
    sales.layer.value = null;
  };
  const save = (): void => {
    sales.layer.value = null;
    sales.savePaper(paperToSave(paper));
  };
  const foot = <PaperFoot check={check} isReading={isReading} onSave={save} onClose={close} />;
  return (
    <FormCheck problems={check.stops}>
      <Overlay
        title="Cargar ventas en papel"
        icon="calendar-clock"
        width={1180}
        isTall={paper.photo.value !== "none"}
        foot={foot}
        onClose={close}
      >
        <FormBody>
          <PaperTop paper={paper} isEmpty={check.count === 0} />
          <PaperPhoto paper={paper} />
          {!useViewport().isPhone.value && <Head />}
          <Rows paper={paper} check={check} />
          {/* Under what comes in, it would move away from the finger. */}
          {!isReading && <MoreSale paper={paper} />}
        </FormBody>
      </Overlay>
    </FormCheck>
  );
};
