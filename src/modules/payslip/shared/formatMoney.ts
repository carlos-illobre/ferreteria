// RF-RS-34: cents as the receipt writes them, «− $ 1.234,56», the same on every machine.
export const formatMoney = (cents: number): string => {
  const [pesos = "", rest] = (Math.abs(cents) / 100).toFixed(2).split(".");
  return `${cents < 0 ? "− " : ""}$ ${pesos.replace(/\B(?=(\d{3})+$)/g, ".")},${rest}`;
};
