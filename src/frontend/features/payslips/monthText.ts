// A month as the screens say it: «2027-04» → «04/2027».
export const monthText = (month: string): string => `${month.slice(5, 7)}/${month.slice(0, 4)}`;
