// What a payment to a customer's account paid off, as Pagos says it (CU-14, RF-CC-05).

// RF-CC-05: «Compra del 01/12», «Compras del 01/12, 05/12 (en parte)»: the purchases it touched, oldest first, and
// whether one of them is still owed in part.
export const coveredText = (dates: string[], isPart: boolean): string =>
  `${dates.length > 1 ? "Compras del" : "Compra del"} ${dates.join(", ")}${isPart ? " (en parte)" : ""}`;
