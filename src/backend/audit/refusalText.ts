// Why an action was not done, in words (RF-AU-19, ADR-0050 §4), by the code of its refusal; a code the screen has no
// words for says only that it was not done.
const texts: Readonly<Record<string, string>> = {
  confirm_cancelled: "Se canceló la confirmación de quién lo hacía.",
  no_permission: "No tenía el permiso.",
  sale_changed: "Otra persona cambió la venta mientras tanto.",
  sale_voided: "La venta ya estaba anulada.",
  order_changed: "Otra persona cambió el pedido mientras tanto.",
  price_changed: "El precio cambió mientras tanto.",
  cash_closed: "La caja ya estaba cerrada.",
  cash_not_open: "La caja no estaba abierta.",
  customer_in_use: "El cliente ya tenía movimientos.",
  invalid_body: "Faltaban datos o no eran válidos.",
};

export const refusalText = (outcome: "done" | "rejected", code: string | null): string | null =>
  outcome === "rejected" && code !== null ? (texts[code] ?? null) : null;
