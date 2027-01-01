// CU-10 RF-GE-07, ADR-0024: what was read, to tell later whether the seller corrected it.
import type { PaperLine, PaperSale } from "./createPaper";

// The product the server linked, or one of the ones it offered: picking it corrects nothing of what the AI read.
const linkedProduct = ({ page, productId }: PaperLine): string | null => {
  const linked = page ? [page.productId, ...page.options.map(({ id }) => id)] : [];
  return linked.includes(productId) ? "linked" : productId;
};

export const paperReadText = (sales: PaperSale[]): string =>
  JSON.stringify(
    sales
      .filter(({ isRead }) => isRead)
      .map((sale) => ({
        ...{ ...sale, id: 0 },
        lines: sale.lines.map((line) => [linkedProduct(line), line.quantity, line.price]),
      })),
  );
