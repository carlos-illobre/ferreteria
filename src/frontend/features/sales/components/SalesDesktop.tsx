// CU-10 RF-VE-09 RF-VE-12
import type { JSX } from "preact";
import { Columns } from "@lib/ui/index";
import { CashBox } from "./CashBox";
import { SalesStats } from "./SalesStats";
import { SalesTable } from "./SalesTable";
import { SalesTools } from "./SalesTools";

// The day's numbers, its sales with their filters and, at the side, the cash register
// (docs/ux/maqueta/desktop/sales).
export const SalesDesktop = (): JSX.Element => (
  <Columns side={<CashBox />} sideWidth="360px" mainRows="auto auto minmax(0, 1fr)">
    <SalesStats />
    <SalesTools />
    <SalesTable />
  </Columns>
);
