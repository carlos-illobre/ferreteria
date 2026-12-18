// CU-12
// A line is its product: a product is in an order only once.
import type { OrderLine } from "@shared/orders/types";

export const lineKey = (line: OrderLine): string => line.productId ?? line.name;
