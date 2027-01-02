// CU-09 RF-PR-05 ADR-0006: the window of the price by hand, out of the first load.
import type { JSX } from "preact";
import { windowsApart } from "@domain/WindowsApart/windowsApart";
import { useSell } from "../useSell";

const ManualPriceWindow = windowsApart.of(
  () => import("./ManualPriceWindow"),
  (file) => file.ManualPriceWindow,
);

export const ManualPriceDialog = (): JSX.Element | null => {
  const sell = useSell();
  const line = sell.lines.value.find(({ productId }) => productId === sell.manualLineId.value);
  if (!line) return null;
  return (
    <ManualPriceWindow key={line.productId} line={line} onClose={() => (sell.manualLineId.value = null)} />
  );
};
