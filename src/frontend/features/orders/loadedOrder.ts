import type { OrderScreenData } from "@shared/orders/types";

// What an order's screen loads: the server's data and, from this device, whose phone is linked to scan for the
// computer (RF-US-06; null without one).
export interface LoadedOrder extends OrderScreenData {
  phoneOwner: string | null;
}
