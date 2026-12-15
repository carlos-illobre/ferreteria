// CU-10 RF-VE-05 RF-VE-08
import type { JSX } from "preact";
import { Amount, Button, Hero, Icon, Notice, Overlay, useViewport } from "@lib/ui/index";
import type { DaySale } from "@shared/sales/types";
import { useSales } from "../useSales";
import { MethodPill } from "./MethodPill";
import text from "./salesText.module.css";
import styles from "./SalesDialog.module.css";

const Foot = ({ sale }: { sale: DaySale }): JSX.Element => {
  const { layer } = useSales();
  const close = (): void => void (layer.value = null);
  if (sale.voidNote)
    return (
      <>
        <span class={styles.spacer} />
        <Button variant="plain" onClick={close}>
          Cerrar
        </Button>
      </>
    );
  return (
    <>
      <Button variant="danger" onClick={() => (layer.value = { kind: "void", saleId: sale.id })}>
        <Icon name="ban" size="s" />
        Anular
      </Button>
      <Button variant="soft" onClick={() => (layer.value = { kind: "return", saleId: sale.id })}>
        <Icon name="undo-2" size="s" />
        Devolver productos
      </Button>
      <span class={styles.spacer} />
      <Button variant="plain" onClick={close}>
        Cerrar
      </Button>
    </>
  );
};

// When, how much, what and how it was paid; a void says when and why.
const SaleSummary = ({ sale }: { sale: DaySale }): JSX.Element => (
  <div class={styles.stack}>
    <Hero label={`${sale.time ?? "En papel"} · ${sale.invoiceType}`}>
      <Amount value={sale.total} />
    </Hero>
    <div class={text.body}>{sale.summary}</div>
    <div class={styles.row}>
      <MethodPill method={sale.paymentMethod} />
      {sale.customer && <span class={text.quiet}>{sale.customer}</span>}
    </div>
    {sale.voidNote && (
      <Notice tone="error" icon="ban" iconSize="m" isInline>
        {sale.voidNote}
      </Notice>
    )}
  </div>
);

const titleOf = (sale: DaySale): string => (sale.time ? `Venta de las ${sale.time}` : "Venta en papel");

// One sale: when, how much, what and how it was paid; it is voided or its products returned from here
// (sales.html openSale). The phone's sheet just says «Venta».
export const SaleDialog = ({ sale }: { sale: DaySale }): JSX.Element => {
  const { layer } = useSales();
  const isPhone = useViewport().isPhone.value;
  return (
    <Overlay
      title={isPhone ? "Venta" : titleOf(sale)}
      icon={isPhone ? undefined : "receipt-text"}
      foot={<Foot sale={sale} />}
      onClose={() => (layer.value = null)}
    >
      <SaleSummary sale={sale} />
    </Overlay>
  );
};
