// es-AR thousands: 95000 → "95.000" (rounded to the peso).
export const formatThousands = (value: number): string =>
  String(Math.round(Math.abs(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
