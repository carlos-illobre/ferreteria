// RNF-30: the most characters each text somebody types may have: the field stops there (its maxLength) and the
// schema of the request refuses more, both from this one place, so what a screen lets type is never refused (S5
// SRV-1). A module's own texts have theirs (roleSchemas, diagramSchemas), and so do the keys (secretCatalog).
export const textLimits = {
  anomalyComment: 500,
  barcode: 64,
  category: 60,
  costName: 200,
  cuit: 20,
  customerDescription: 1000,
  customerName: 200,
  deliveryNote: 60,
  // Several percentages, «10+5+3» (RF-CO-05).
  discounts: 80,
  email: 254,
  invoiceNumber: 200,
  location: 120,
  // A number as it is typed: an amount, a quantity, a percentage, a time.
  number: 20,
  // An address or a project of «Datos públicos».
  publicValue: 254,
  reason: 80,
  report: 5000,
  reportComment: 2000,
} as const;
