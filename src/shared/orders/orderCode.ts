// CU-12: an order as the screens name it, «P-0045», from its correlative number (ADR-0022 §5), and back.
export const orderCode = (number: number): string => `P-${String(number).padStart(4, "0")}`;

// The code was checked by orderIdSchema («P-» and digits).
export const orderNumber = (code: string): number => Number(code.slice(2));
