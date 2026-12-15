import type { AccountLine, CustomerAccount, CustomerSummary } from "@shared/customers/types";

// Invented customers (docs/ux/maqueta/_fuente/pantallas/customers.html and customer.html). What each
// owes is not stored: api.ts works it out from the lines, at today's prices (RF-CC-04).
type Customer = Omit<CustomerSummary, "debt">;

const base = { logoUrl: null, invoiceType: "B" as const, cuit: null, canUseAccount: true, isBlocked: false };

// [quantity, the unit price the day it was taken, the markup of the sale]
const line = (date: string, productId: string, [quantity, takenPrice, markup]: number[]): AccountLine => ({
  date,
  productId,
  quantity: quantity ?? 0,
  takenPrice: takenPrice ?? 0,
  markup: markup ?? 0,
  manualPrice: null,
  costRise: 0,
});

const account = (customer: Customer, lines: AccountLine[] = []): CustomerAccount => ({
  customer: { ...customer, debt: 0 },
  lines,
  payments: [],
  paidInPart: {},
  blockedSince: null,
});

// Los Álamos: the account of the mockup's «Cliente» screen, with a sale at a manual price.
const losAlamos: CustomerAccount = {
  ...account(
    {
      ...base,
      id: "la",
      name: "Constructora Los Álamos",
      description: "Obras en el barrio; paga a fin de mes",
      invoiceType: "A",
      cuit: "30-12345678-9",
      initials: "LA",
      lastPurchase: "Hoy",
      daysWithoutPaying: 17,
    },
    [
      line("11/12", "p7", [25, 3231, 200]),
      line("11/12", "p1", [4, 6000, 100]),
      line("04/12", "p5", [20, 6000, 300]),
      line("04/12", "p2", [6, 7000, 200]),
      { ...line("21/11", "p3", [2, 17000, 50]), manualPrice: 17000, costRise: 6 },
      line("21/11", "p6", [10, 7000, 100]),
      line("14/11", "p8", [300, 100, 300]),
    ],
  ),
  payments: [
    { date: "28/11", amount: 150000, method: "transfer", covered: "Compras del mes anterior" },
    { date: "31/10", amount: 220000, method: "cash", covered: "Compras del mes anterior" },
    { date: "03/10", amount: 95000, method: "mp", covered: "Compras del mes anterior" },
  ],
};

const others = (days: number | null) => ({ ...base, daysWithoutPaying: days });

export const customerAccounts: CustomerAccount[] = [
  losAlamos,
  account(
    {
      ...others(9),
      id: "pr",
      name: "Plomería Ruiz",
      description: "Plomero del barrio",
      initials: "PR",
      lastPurchase: "Hace 3 días",
    },
    [line("12/12", "p5", [8, 3090, 100]), line("28/11", "p7", [32.5, 2910, 200])],
  ),
  account(
    {
      ...others(6),
      id: "dt",
      name: "Electricidad Don Tito",
      description: "Electricista, paga los viernes",
      initials: "DT",
      lastPurchase: "Hace 6 días",
    },
    [
      line("09/12", "p2", [3, 3590, 50]),
      line("09/12", "p4", [4, 12090, 50]),
      line("09/12", "p7", [10, 2910, 200]),
    ],
  ),
  account(
    {
      ...others(12),
      id: "vn",
      name: "Club Social Villa Norte",
      description: "Mantenimiento del club",
      initials: "VN",
      lastPurchase: "Hace 12 días",
    },
    [line("03/12", "p7", [21.5, 1210, 25]), line("03/12", "p1", [7, 4510, 50])],
  ),
  account(
    {
      ...others(20),
      id: "pc",
      name: "Pinturerías del Centro (sucursal 2) — compras de mantenimiento",
      description: "Nombre largo de prueba",
      initials: "PC",
      lastPurchase: "Hace 20 días",
    },
    [line("25/11", "p1", [1, 3760, 25]), line("25/11", "p7", [12.5, 1210, 25])],
  ),
  account({
    ...others(null),
    id: "ms",
    name: "Metalúrgica Sur SRL",
    description: "Paga en el momento · Factura A",
    invoiceType: "A",
    cuit: "30-23456789-0",
    canUseAccount: false,
    initials: "MS",
    lastPurchase: "Ayer",
  }),
  account({
    ...others(null),
    id: "hg",
    name: "Herrería Hermanos Gómez",
    description: "Herrería de obra",
    initials: "HG",
    lastPurchase: "Hace 1 mes",
  }),
  {
    ...account(
      {
        ...others(41),
        id: "ve",
        name: "Vecino de la esquina",
        description: "Paga a fin de mes",
        initials: "VE",
        isBlocked: true,
        lastPurchase: "Hace 41 días",
      },
      [line("04/11", "p5", [1, 2320, 50]), line("04/11", "p7", [27.5, 1450, 50])],
    ),
    blockedSince: "01/12",
  },
];
