// RF-LP-23: who gets a product's list price today, on its own screen or to price a sale (permisos.md): only they see its supplier's row.
import type { PermissionId } from "@modules/access/shared/types";

export const priceReaders = ["products.view", "sell.charge"] as const satisfies readonly PermissionId[];
