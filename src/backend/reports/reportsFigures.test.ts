// RF-RE-01, RF-RE-02, RF-RE-05, RF-IN-10: they are money, so every figure of Reportes is compared with the one worked out
// the plain way (referenceFixtures), what the customers owe among them (RF-CC-04, RF-CC-05), over an invented year seen from many moments: sales voided, returned, on account, on
// paper and of goods whose cost changed (yearFixtures).
import { beforeAll, expect, it } from "vitest";
import { type Books, moments, progressFigures, total, yearBooks } from "@backend/app/booksFixtures";
import { businessDay } from "@backend/app/businessDay";
import { owedBy } from "@backend/app/owedFixtures";
import { commonIds } from "@backend/db/seed/commonIds";
import { addDays } from "@modules/es-ar/shared/addDays";
import { periodFigures } from "./referenceFixtures";
import { reportsNow, reportsYear } from "./reportsScreen";

let books: Books;
beforeAll(async () => {
  books = await yearBooks();
}, 60_000);

it.each(moments)("Reportes at %s: every figure of the four periods", async (moment) => {
  const now = new Date(moment);
  const at = { today: businessDay(now), now };
  const viewer = { userId: commonIds.users[0], can: () => false, require: () => undefined };
  const { periods: short, today } = await reportsNow(books.db, { now, viewer });
  const periods = { ...short, year: await reportsYear(books.db, now) };
  for (const period of ["day", "week", "month", "year"] as const) {
    const { payments, ...figures } = periodFigures(books, period, at);
    expect({ period, ...periods[period] }).toMatchObject({ period, ...figures });
    expect(periods[period].payments).toMatchObject(payments);
    expect(periods[period].topSold).toEqual(figures.topSold);
  }
  expect(today.customersOwe).toBe(total([...(await owedBy(books)).values()]));
  const { percent, counted, value } = await progressFigures(books, addDays(at.today, -29));
  expect(today).toMatchObject({ countedShare: percent, countedProducts: counted, countedValue: value });
});
