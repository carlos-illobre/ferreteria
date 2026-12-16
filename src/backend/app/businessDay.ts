// The business day of an instant: the shop's calendar day in Argentina, whatever the server's zone
// (ADR-0023 §5). Sales of the day, cash register and reports go by it.
const argentina = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });

// en-CA writes the date as YYYY-MM-DD, the ISO day the app uses everywhere.
export const businessDay = (instant: Date): string => argentina.format(instant);
