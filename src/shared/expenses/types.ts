// What Costos fijos exchanges with the backend (CU-15, RF-RE-03).

// A fixed cost already paid this month: rent, salaries, services, taxes and others.
export interface FixedCost {
  id: string;
  // One of the categories set in Administración (RF-RE-03: alquiler, sueldos, servicios, impuestos, otros).
  category: string;
  name: string;
  // The day it was paid (ISO date).
  paidOn: string;
  amount: number;
  // It repeats every month: next month it is created on its own, to confirm.
  isRecurring: boolean;
  // The name of the receipt read to fill it in; its photo is deleted once the cost is confirmed (ADR-0026 §2).
  receiptName: string | null;
}

// A recurring cost created on its own this month, waiting for a tap to confirm its amount.
export interface RecurringCost {
  id: string;
  category: string;
  name: string;
  // Last month's amount, proposed again.
  amount: number;
}
