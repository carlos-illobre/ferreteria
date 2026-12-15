import { useStore } from "@lib/store/useStore";
import { ProductRecordContext, type ProductRecordStore } from "./ProductRecordContext";

export const useProductRecord = (): ProductRecordStore => useStore(ProductRecordContext);
