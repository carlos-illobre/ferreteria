// CU-10 RF-VE-16
import type { NotebookOption } from "@shared/sales/types";
import type { PaperLine } from "./createPaper";

const nothing: NotebookOption[] = [];

// The products like what the page said, while none is picked nor another searched: with the box as it was read, or emptied.
export const offeredProducts = ({ page, productId, product }: PaperLine): NotebookOption[] => {
  if (!page || productId !== null) return nothing;
  return product === page.product || product === "" ? page.options : nothing;
};
