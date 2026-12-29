// CU-26, RF-AN-03: how the anomaly of a salary receipt shows: which month it is of and the way to it, never whose it is.
import { payslipAnomalyKinds as kinds } from "@shared/anomalies/kinds/payslipAnomalyKinds";
import type { AnomalyType } from "@shared/anomalies/types";
import { reviewOnly, type Look } from "./anomalyLook";

const receiptUnissued: Look = ({ subject, originId }) =>
  reviewOnly({
    ...{ kind: "payroll", title: kinds.receiptUnissued.title },
    what: `${subject} · aprobado, y ya pasaron los días hábiles para pagar`,
    ...{ alt: "Ver el recibo", origin: originId ? `/payslip/${originId}` : "/payslips" },
  });

export const payslipLooks = { receiptUnissued } satisfies Partial<Record<AnomalyType, Look>>;
