// CU-09 RF-VE-15: before charging, what is easy to get wrong: the total, how it is paid, the invoice, the customer and how
// many products. It shows the sale as it is now, and charges only that.
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { countText } from "@modules/es-ar/shared/countText";
import { ConfirmDialog, Facts, Notice, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { takeSale } from "../actions/takenSale";
import type { SellStore } from "../SellContext";
import { useSell } from "../useSell";
import { NewPricesNotice } from "./NewPricesNotice";
import { toFinder } from "./toFinder";

// What just appeared was not read yet: a second tap, or Enter, was meant for what was there before (RF-TE-13).
const newMs = 600;

const factsOf = (sell: SellStore): [string, string][] => [
  ["Cómo paga", sell.payment.value.name],
  ["Factura", sell.invoice.value],
  ["Cliente", sell.customer.value?.name ?? "De mostrador"],
  ["Lleva", countText(sell.lines.value.length, "producto")],
];

interface Seen {
  figures: string;
  at: number;
  isFirst: boolean;
}
// Since when these figures are in sight, and whether there were others before in this window.
const useSeen = (figures: string): { current: Seen } => {
  const seen = useRef<Seen>({ figures, at: performance.now(), isFirst: true });
  if (seen.current.figures !== figures) seen.current = { figures, at: performance.now(), isFirst: false };
  return seen;
};

const Changed = ({ isShown }: { isShown: boolean }): JSX.Element | null => {
  if (Object.keys(useSell().oldPrices.value).length > 0) return <NewPricesNotice />;
  return isShown ? (
    <Notice tone="urgent" icon="circle-alert" isInline>
      La venta cambió. No se cobró: revisala antes de seguir.
    </Notice>
  ) : null;
};

const Window = (): JSX.Element => {
  const sell = useSell();
  const shown = takeSale(sell);
  const seen = useSeen(JSON.stringify(shown));
  const isPhone = useViewport().isPhone.value;
  const confirm = async (): Promise<void> => {
    if (performance.now() - seen.current.at < newMs) return;
    await sell.confirmCharge(shown);
    // RF-TE-43: charged, the cursor is in the search box for the next customer; on the phone its keyboard would open.
    if (!sell.lines.value.length && !isPhone) toFinder();
  };
  return (
    <ConfirmDialog
      title={`¿Cobrar ${shown.failed.money}?`}
      icon="wallet"
      confirmLabel="Cobrar"
      isUsual
      onClose={() => (sell.isAsking.value = false)}
      onConfirm={() => void confirm()}
    >
      <Stack>
        <Changed isShown={!seen.current.isFirst} />
        <Facts rows={factsOf(sell)} />
      </Stack>
    </ConfirmDialog>
  );
};

export const ChargeConfirm = (): JSX.Element | null => {
  const sell = useSell();
  return sell.isAsking.value && sell.lines.value.length > 0 ? <Window /> : null;
};
