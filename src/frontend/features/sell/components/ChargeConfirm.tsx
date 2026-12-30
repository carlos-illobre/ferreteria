// CU-09 RF-VE-15: before charging, what is easy to get wrong: the total, how it is paid, the invoice, the customer and how
// many products. It shows the sale as it is now, and charges only that.
import type { JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { ConfirmDialog, Facts, Notice, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { takeSale } from "../actions/takenSale";
import type { SellStore } from "../SellContext";
import { useSell } from "../useSell";
import { chargeFacts } from "./chargeFacts";
import { NewPricesNotice } from "./NewPricesNotice";
import { finderWithCursor, toFinder, writeInFinder } from "./toFinder";

// What just appeared was not read yet: a second tap, or Enter, was meant for what was there before (RF-TE-13).
const newMs = 600;

interface Seen {
  figures: string;
  at: number;
  isFirst: boolean;
}
type SeenRef = { current: Seen };
const isUnread = ({ current }: SeenRef): boolean => performance.now() - current.at < newMs;
const readAgain = ({ current }: SeenRef): void => void (current.at = performance.now());

// Since when these figures are in sight, and whether there were others before in this window.
const useSeen = (figures: string): SeenRef => {
  const seen = useRef<Seen>({ figures, at: performance.now(), isFirst: true });
  if (seen.current.figures !== figures) seen.current = { figures, at: performance.now(), isFirst: false };
  return seen;
};

const isPress = ({ key }: KeyboardEvent): boolean => key === "Enter" || key === " ";
const isShortcut = ({ altKey, ctrlKey, metaKey }: KeyboardEvent): boolean => altKey || ctrlKey || metaKey;
// Meant for this window: a shortcut, or a press once it could be read.
const isReaders = (event: KeyboardEvent, seen: SeenRef): boolean =>
  isShortcut(event) || (isPress(event) && !isUnread(seen));
const isWritten = ({ key }: KeyboardEvent): boolean => key.length === 1 || key === "Enter";
const stop = (event: Event): void => {
  event.preventDefault();
  event.stopImmediatePropagation();
};

// It opened by itself, maybe in the middle of a word: each key says that nobody is reading it yet, so its moment starts
// again, and an Enter or a space in it presses nothing. What was being written goes on in the search box when it closes.
const useTypedOver = (isAgain: boolean, seen: SeenRef): void => {
  // Read as it is first drawn: the cursor is still where they were writing.
  const finder = useRef(isAgain ? finderWithCursor() : null);
  useLayoutEffect(() => {
    if (!isAgain) return;
    let typed = "";
    const onKeyDown = (event: KeyboardEvent): void => {
      if (isReaders(event, seen)) return;
      readAgain(seen);
      if (event.key.length === 1) typed += event.key;
      if (isWritten(event)) stop(event);
    };
    // detail 0: pressed with a key, by the browser or by the mark of the arrows.
    const onClick = (event: MouseEvent): void => {
      if (event.detail > 0 || !isUnread(seen)) return;
      readAgain(seen);
      stop(event);
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("click", onClick, true);
      if (finder.current) writeInFinder(finder.current, typed);
    };
  }, []);
};

const hasNewPrices = (sell: SellStore): boolean => Object.keys(sell.oldPrices.value).length > 0;

// Opened by itself, the title says why.
const titleOf = (sell: SellStore, money: string): string => {
  const asks = `¿Cobrar ${money}?`;
  if (!sell.isAskingAgain.value) return asks;
  return `${asks} ${hasNewPrices(sell) ? "Cambió un precio" : "La venta cambió"}`;
};

const Changed = ({ isShown }: { isShown: boolean }): JSX.Element | null => {
  if (hasNewPrices(useSell())) return <NewPricesNotice />;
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
  const isAgain = sell.isAskingAgain.value;
  useTypedOver(isAgain, seen);
  const isPhone = useViewport().isPhone.value;
  const close = (): void => void (sell.isAsking.value = false);
  const confirm = async (): Promise<void> => {
    if (isUnread(seen)) return;
    await sell.confirmCharge(shown);
    // RF-TE-43: charged, the cursor is in the search box for the next customer; on the phone its keyboard would open.
    if (!sell.lines.value.length && !isPhone) toFinder();
  };
  return (
    <ConfirmDialog
      title={titleOf(sell, shown.failed.money)}
      icon="wallet"
      confirmLabel="Cobrar"
      isUsual
      startsBack={isAgain}
      onClose={close}
      // The second click of a double one on «Cobrar» falls there.
      onOutside={() => isUnread(seen) || close()}
      onConfirm={() => void confirm()}
    >
      <Stack>
        <Changed isShown={isAgain || !seen.current.isFirst} />
        <Facts rows={chargeFacts(sell)} />
      </Stack>
    </ConfirmDialog>
  );
};

export const ChargeConfirm = (): JSX.Element | null => {
  const sell = useSell();
  return sell.isAsking.value && sell.lines.value.length > 0 ? <Window /> : null;
};
