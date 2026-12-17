// An amount of pesos as the anomalies name it («$ 18.000», «$ 1.234,5»): the subject of a void, a return or a
// cash difference (CU-03).
const pesos = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });

export const moneyText = (cents: number): string => `$ ${pesos.format(cents / 100)}`;
