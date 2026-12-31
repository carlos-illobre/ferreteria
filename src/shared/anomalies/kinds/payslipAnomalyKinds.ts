// CU-26, RF-AN-03, RF-AN-04: the anomaly of the salary receipts: one approved that nobody issued once the days to pay are over. Seen and
// reviewed with «Recibos de sueldo», never with «Anomalías del negocio»; it stores only the month: neither whose it is nor an amount. How Anomalías
// draws it: backend/anomalies/payslipLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";
import { monthName } from "@modules/payslip/shared/monthName";

const month = v.pipe(v.string(), v.regex(/^\d{4}-(0[1-9]|1[0-2])$/));

export const payslipAnomalyKinds = {
  receiptUnissued: declareKind({
    ...{ id: "receiptUnissued", title: "Recibo de sueldo sin emitir", data: v.object({ month }) },
    ...{ seeWith: "payroll.manage", reviewWith: "payroll.manage", repeat: "once" },
    text: (data) => `El de ${monthName(data.month)} de ${data.month.slice(0, 4)} está aprobado`,
  }),
};
