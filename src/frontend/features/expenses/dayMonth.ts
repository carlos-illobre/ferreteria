// «2026-12-01» → «01/12», as the table shows the day of the payment.
export const dayMonth = (isoDate: string): string => `${isoDate.slice(8, 10)}/${isoDate.slice(5, 7)}`;
