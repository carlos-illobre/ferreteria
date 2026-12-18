// CU-06
// The product on screen, for every piece of its screen (read it with useProductRecord).
import { createContext } from "preact";
import type { ProductRecord } from "./createProductRecord";
import type { ProductRecordActions } from "./productRecordActions";

export type ProductRecordStore = ProductRecord & ProductRecordActions;

export const ProductRecordContext = createContext<ProductRecordStore | null>(null);
