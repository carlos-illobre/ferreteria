// Who gets the catalogue on the device and its changes (permisos.md «Lo que comparten varias pantallas», ADR-0029,
// ADR-0047 §4): every screen with a finder. The same for its requests and for the «el catálogo cambió» event.
import type { PermissionId } from "@modules/access/shared/types";

export const catalogReaders: readonly PermissionId[] = [
  "products.view",
  "sell.charge",
  "count.save",
  "orders.manage",
  "receive.save",
];
