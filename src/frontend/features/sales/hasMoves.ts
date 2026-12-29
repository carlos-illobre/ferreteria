// CU-10 RF-VE-09: whether money moved in the day's cash besides its sales: it can then be closed without any sale.
import type { SalesDay } from "@shared/sales/types";

export const hasMoves = ({ moves }: SalesDay): boolean => moves.paid.length + moves.givenBack.length > 0;
