import type { Customer } from "@shared/sell/types";

// Invented customers (docs/ux/maqueta/_fuente/pantallas/sell.html); the debt matches Clientes.
export const customers: Customer[] = [
  { id: "la", name: "Constructora Los Álamos", invoiceType: "A", canUseAccount: true, debt: 464779 },
  { id: "ms", name: "Metalúrgica Sur SRL", invoiceType: "A", canUseAccount: false, debt: null },
  { id: "pr", name: "Plomería Ruiz", invoiceType: "B", canUseAccount: true, debt: 132500 },
];
