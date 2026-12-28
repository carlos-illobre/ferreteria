// CU-15 RF-CO-04 RNF-06
import type { JSX } from "preact";
import { Amount, Button, Hero, Overlay, OverlayFoot, useViewport } from "@modules/ui-kit/client/ui/index";
import type { SupplierInvoice } from "@shared/invoices/types";
import { dueText } from "../dueText";
import { useInvoices } from "../useInvoices";
import { payTip } from "../payTip";

interface FootProps {
  invoice: SupplierInvoice;
  onPay: () => void;
  onClose: () => void;
}

const PayButton = ({ isPhone, onPay }: { isPhone: boolean; onPay: () => void }): JSX.Element => (
  <Button
    data-shortcut="window.main"
    variant="soft"
    size={isPhone ? "lg" : "md"}
    icon="check"
    iconSize="s"
    isBlock={isPhone}
    tip={isPhone ? undefined : payTip}
    onClick={onPay}
  >
    Marcar pagada
  </Button>
);

// Paid: only «Cerrar»; to be paid: «Marcar pagada», alone and wide on the phone.
const Foot = ({ invoice, onPay, onClose }: FootProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  if (invoice.paidDate !== null)
    return (
      <OverlayFoot>
        <Button variant="soft" onClick={onClose}>
          Cerrar
        </Button>
      </OverlayFoot>
    );
  if (isPhone) return <PayButton isPhone onPay={onPay} />;
  return (
    <OverlayFoot back={{ label: "Cerrar", onClick: onClose }}>
      <PayButton isPhone={false} onPay={onPay} />
    </OverlayFoot>
  );
};

// An invoice opened from its card or its phone row: the total, when it is due, and «Marcar pagada».
export const InvoiceDetail = (): JSX.Element | null => {
  const invoices = useInvoices();
  const opened = invoices.opened.value;
  const invoice = invoices.all.value.find(({ id }) => id === opened?.id);
  if (!opened || !invoice) return null;
  const close = (): void => void (invoices.opened.value = null);
  const pay = (): void => {
    close();
    invoices.markPaid(invoice.id);
  };
  return (
    <Overlay
      title={invoice.supplier}
      subtitle={`Factura ${invoice.number}`}
      icon={opened.hasIcon ? "receipt-text" : undefined}
      foot={<Foot invoice={invoice} onPay={pay} onClose={close} />}
      onClose={close}
    >
      <Hero note={dueText(invoice, invoices.data.today)}>
        <Amount value={invoice.total} />
      </Hero>
    </Overlay>
  );
};
