// CU-07 RF-LP-14 RF-CO-08
import type { JSX } from "preact";
import { Pill } from "@modules/ui-kit/client/ui/index";
import type { ProductStatus } from "@shared/catalog/types";

const pills: Partial<Record<ProductStatus, { tone: "brand" | "urgent" | "error"; label: string }>> = {
  discontinued: { tone: "urgent", label: "Discontinuado" },
  provisional: { tone: "brand", label: "Provisorio" },
  notForSale: { tone: "error", label: "No vendible" },
};

export interface StatusPillProps {
  status: ProductStatus;
}

// The state of a product that is not simply listed, next to its price.
export const StatusPill = ({ status }: StatusPillProps): JSX.Element | null => {
  const pill = pills[status];
  return pill ? <Pill tone={pill.tone}>{pill.label}</Pill> : null;
};
