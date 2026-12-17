// CU-11 RF-IN-13: what Inventario loads from its api.ts.
import type { IconName } from "@lib/ui/Icon/Icon";
import type { CountScreenData } from "@shared/count/types";

// What Inventario opens with besides the products, which come from the device's catalog (ADR-0029).
export interface CountData extends CountScreenData {
  // The icon each suggestion is drawn with; without one, a package.
  icons: Record<string, IconName>;
  phoneOwner: string | null;
  // What the screen opens with: the product being counted and what was typed.
  productId: string | null;
  typed: string;
}
