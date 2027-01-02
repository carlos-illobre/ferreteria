// CU-09 RF-VE-18: the unit of a product of the sale changed on another screen or device, or the sale comes back from before the change: its
// line is the same goods for the same money, in the new one, and it is said. Until the returned function stops it.
import { effect } from "@preact/signals";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { saleUnitNames } from "@shared/sell/saleUnitNames";
import { lineInUnit } from "@shared/sell/lineInUnit";
import type { SaleLine, SaleUnit } from "@shared/sell/types";
import type { Sell } from "./createSell";

const said = ({ quantity }: SaleLine, unit: SaleUnit | null | undefined): string =>
  `${formatDecimal(quantity)} ${saleUnitNames(unit ?? null).short}`;

const tell = (sell: Sell, before: SaleLine, line: SaleLine): void => {
  const { name, unit } = sell.productOf(line);
  // A bigger bag, of the same kilos: the sale has as many.
  if (before.quantity === line.quantity && before.unit === line.unit) return;
  const text = `Cambió cómo se vende «${name}»: ${said(before, before.unit)} → ${said(line, unit)}`;
  showToast({ text, icon: "ruler" });
};

export const followUnits = (sell: Sell): (() => void) =>
  effect(() => {
    const lines = sell.lines.value;
    const now = lines.map((line) => lineInUnit(line, sell.productOf(line)));
    const changed = now.flatMap((line, at) =>
      line === lines[at] ? [] : [[lines[at] as SaleLine, line] as const],
    );
    if (!changed.length) return;
    sell.lines.value = now;
    for (const [before, line] of changed) tell(sell, before, line);
  });
