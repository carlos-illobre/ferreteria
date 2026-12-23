// «2026-12-14» → «14/12», as lists and notices say a day of this year.
export const dayMonth = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
