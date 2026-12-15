import { useStore } from "@lib/store/useStore";
import { SalesContext, type SalesStore } from "./SalesContext";

export const useSales = (): SalesStore => useStore(SalesContext);
