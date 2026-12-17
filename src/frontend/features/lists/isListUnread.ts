// A file no reader could take is not a list yet (CU-04 alternative flows).
import type { SupplierList } from "@shared/lists/types";

export const isListUnread = ({ state }: SupplierList): boolean => state === "pending" || state === "rejected";
