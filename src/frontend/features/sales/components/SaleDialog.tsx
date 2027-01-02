// CU-10 RF-VE-05 RF-VE-08 RF-US-22
import type { JSX } from "preact";
import {
  Amount,
  Button,
  Hero,
  Notice,
  Overlay,
  OverlayFoot,
  Stack,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import type { DaySale } from "@shared/sales/types";
import { useSales } from "../useSales";
import { whoText } from "../whoText";
import { MethodPill } from "./MethodPill";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SalesDialog.module.css";

const Foot = ({ sale }: { sale: DaySale }): JSX.Element => {
  const { layer } = useSales();
  const close = (): void => void (layer.value = null);
  // RF-US-22: with «Anular y devolver».
  const start = !sale.voidNote && canDo("sales.void") && (
    <>
      <Button
        variant="danger"
        icon="ban"
        data-shortcut="sales.void"
        onClick={() => (layer.value = { kind: "void", saleId: sale.id })}
      >
        Anular
      </Button>
      <Button
        variant="soft"
        icon="undo-2"
        data-shortcut="sales.return"
        onClick={() => (layer.value = { kind: "return", saleId: sale.id })}
      >
        Devolver productos
      </Button>
    </>
  );
  return (
    <OverlayFoot start={start}>
      <Button variant="plain" onClick={close}>
        Cerrar
      </Button>
    </OverlayFoot>
  );
};

// When, how much, what, how it was paid and who sold (RF-VE-19); a void says when and why.
const SaleSummary = ({ sale }: { sale: DaySale }): JSX.Element => (
  <Stack>
    <Hero label={`${sale.time ?? "En papel"} · ${sale.invoiceType}`}>
      <Amount value={sale.total} />
    </Hero>
    <div class={text.body}>{sale.summary}</div>
    <div class={styles.row}>
      <MethodPill method={sale.paymentMethod} />
      {sale.customer && <span class={text.quiet}>{sale.customer}</span>}
    </div>
    {whoText(sale) && <div class={text.quiet}>{whoText(sale)}</div>}
    {sale.voidNote && (
      <Notice tone="error" icon="ban" iconSize="m" isInline>
        {sale.voidNote}
      </Notice>
    )}
  </Stack>
);

const titleOf = (sale: DaySale): string => (sale.time ? `Venta de las ${sale.time}` : "Venta en papel");

// One sale: when, how much, what and how it was paid; it is voided or its products returned from here.
// The phone's sheet just says «Venta».
export const SaleDialog = ({ sale }: { sale: DaySale }): JSX.Element => {
  const { layer } = useSales();
  const isPhone = useViewport().isPhone.value;
  return (
    <Overlay
      title={isPhone ? "Venta" : titleOf(sale)}
      icon="receipt-text"
      isIconDesktopOnly
      foot={<Foot sale={sale} />}
      onClose={() => (layer.value = null)}
    >
      <SaleSummary sale={sale} />
    </Overlay>
  );
};
