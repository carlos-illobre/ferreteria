import { formatThousands } from "./formatThousands";

export interface CountTextOptions {
  // The plural when it is not the word plus «s» («cambios sin guardar», «borradores»).
  many?: string;
  // «1.234 productos» instead of «1234 productos».
  hasThousands?: boolean;
}

// «1 factura», «3 facturas», and «0 facturas»: zero takes the plural, as Spanish says it.
// Replaces the plurals in features/catalog/components/SupplierFilter.tsx, sales/components/PaperFoot.tsx,
// sales/components/SaleCount.tsx, admin/components/ParamsCard.tsx, invoices/components/OwedList.tsx,
// invoices/components/InvoicesPhone.tsx, invoices/dueText.ts (lateText), feedback/components/ReportItem.tsx,
// receive/lineTexts.ts, sell/components/pendingText.ts, product/components/PhoneData.tsx, orders/components/
// OrdersPhone.tsx (plural) and the «N productos» with formatThousands in count, lists and price-history.
export const countText = (count: number, one: string, options: CountTextOptions = {}): string => {
  const figure = options.hasThousands ? formatThousands(count) : String(count);
  return `${figure} ${count === 1 ? one : (options.many ?? `${one}s`)}`;
};
