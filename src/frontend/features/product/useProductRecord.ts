// CU-06: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { ProductRecordContext, type ProductRecordStore } from "./ProductRecordContext";

export const useProductRecord = (): ProductRecordStore => useStore(ProductRecordContext);
