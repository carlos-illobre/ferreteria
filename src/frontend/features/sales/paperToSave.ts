// CU-10 RF-VE-05 RF-VE-17 RF-GE-07
import type { PaperSales } from "@shared/sales/types";
import type { Paper, PaperLine, PaperSale } from "./createPaper";
import { paperReadText } from "./paperReadText";
import { soldUnitNow } from "./soldUnitNow";
import { parseAmount } from "./parseAmount";

const isEmpty = (sale: PaperSale): boolean => sale.lines.every(({ product }) => !product.trim());

// RF-VE-17: what the server remembers its product by; one typed by hand, nothing.
const notedOf = ({ page, isPicked }: PaperLine): PaperSales["sales"][number]["lines"][number]["noted"] =>
  page?.noted ? { text: page.noted, isPicked } : null;

// RF-VE-05: the sales with a product, as the server takes them (paperCheck already said nothing is missing).
export const paperToSave = (paper: Paper): PaperSales => {
  const reading = paper.reading.value;
  return {
    day: paper.date.value,
    sales: paper.sales.value
      .filter((sale) => !isEmpty(sale))
      .map(({ lines, paymentMethod, invoiceType, customerId }) => ({
        lines: lines
          .filter(({ product }) => product.trim())
          .map((line) => ({
            productId: line.productId as string,
            quantity: parseAmount(line.quantity),
            price: parseAmount(line.price),
            noted: notedOf(line),
            // The one its box shows (RF-VE-18).
            unit: soldUnitNow(line.productId),
          })),
        ...{ paymentMethod, invoiceType, customerId },
      })),
    reading: reading && {
      readingId: reading.readingId,
      isCorrected: paperReadText(paper.sales.value) !== reading.read,
    },
  };
};
