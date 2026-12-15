import type { OrderLine } from "@shared/orders/types";

// A line is its product: a product is in an order only once.
export const lineKey = (line: OrderLine): string => line.productId ?? line.name;
