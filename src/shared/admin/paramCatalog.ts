// Every parameter of Administración with its initial value, its minimum and, if any, its maximum (RF-CF-03,
// RF-CF-04): the ones not changed keep this value. Values in the parameter's own unit (%, $, US$, días, m…); without a minimum,
// negatives are valid (a discount); «decimals», the most it takes. The security numbers are never here: securityLimits.ts (RF-CF-17).
export const paramCatalog = {
  // RF-PR-02: the markups offered when selling.
  pcts0: { initial: 300, min: 0 },
  pcts1: { initial: 200, min: 0 },
  pcts2: { initial: 100, min: 0 },
  pcts3: { initial: 50, min: 0 },
  pcts4: { initial: 25, min: 0 },
  // RF-PR-16: the VAT rate of the products whose list does not say theirs (the general one: Ley 23.349, art. 28).
  vat: { initial: 21, min: 0, max: 100, decimals: 2 },
  // RF-PR-07: the multiple the total is rounded up to.
  round: { initial: 1000, min: 0 },
  // RF-PR-10: % off the suggested price that opens an anomaly.
  manualTh: { initial: 30, min: 0 },
  // RF-PR-11: surcharge by payment method: cash, Mercado Pago, transfer, debit, credit, account.
  pay0: { initial: 0 },
  pay1: { initial: 0 },
  pay2: { initial: 0 },
  pay3: { initial: 0 },
  pay4: { initial: 0 },
  pay5: { initial: 0 },
  // RF-VE-07: the sale step of the metre, the kilo and the litre.
  step0: { initial: 0.5, min: 0 },
  step1: { initial: 0.1, min: 0 },
  step2: { initial: 0.5, min: 0 },
  // RF-VE-05: days back a paper sale can be loaded.
  paperDays: { initial: 7, min: 0 },
  // RF-SC-11: hours a device goes on selling without an answer of the server.
  offlineHours: { initial: 12, min: 1, max: 24 },
  // RF-IN-10: days of sales the count's progress looks at.
  days: { initial: 30, min: 0 },
  // RF-AN-03 thresholds: count difference (units), invoice price (%), late order (days), cost rise (%), sale
  // below cost (%), unread rows (%) and the symbolic price ($, RF-LP-14).
  countDiff: { initial: 1, min: 0 },
  priceDiff: { initial: 2, min: 0 },
  late: { initial: 2, min: 0 },
  costUp: { initial: 15, min: 0 },
  belowCost: { initial: 0, min: 0 },
  badRows: { initial: 5, min: 0 },
  symbolic: { initial: 1, min: 0 },
  // RF-AN-10: years an error of the application is kept once reviewed.
  errorYears: { initial: 1, min: 1, max: 10 },
  // RNF-23: the monthly cap of AI spending, in US$.
  aiMax: { initial: 10, min: 0 },
  // RF-PN-07, RF-PN-13: earlier versions kept of each process diagram, at most 50 (the BPMN module's bound).
  diagramVersions: { initial: 20, min: 0, max: 50 },
} satisfies Record<string, { initial: number; min?: number; max?: number; decimals?: number }>;
