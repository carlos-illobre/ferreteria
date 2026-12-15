import { useContext } from "preact/hooks";
import type { Sales } from "./createSales";
import { SalesContext } from "./SalesContext";

export const useSales = (): Sales => useContext(SalesContext) as Sales;
