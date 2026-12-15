// «Armar» in Pedidos opens the supplier's order with its suggested products already added: the order
// takes them once it is open, where it can be undone.
const pending = new Set<string>();

export const suggestedOnOpen = {
  ask: (orderId: string): void => void pending.add(orderId),
  // True once for an order that asked for them.
  take: (orderId: string): boolean => pending.delete(orderId),
};
