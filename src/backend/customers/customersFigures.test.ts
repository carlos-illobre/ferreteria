// RF-CC-02, RF-CC-04, RF-CC-05, RF-CC-06, RF-VE-08: they are money, so what Clientes says of each customer is compared
// with the same worked out the plain way from the whole tables (app/booksFixtures), over an invented year: what it owes,
// its last purchase, the days without paying and each payment with what it paid off and what was given back.
import { beforeAll, expect, it } from "vitest";
import { type All, type Books, yearBooks } from "@backend/app/booksFixtures";
import { owedBy } from "@backend/app/owedFixtures";
import { seededAt } from "@backend/app/seededApp";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import type { AccountPayment, CustomerData, CustomerSummary } from "@shared/customers/types";
import { customerDebts } from "./customerDebts";
import { customerScreen } from "./customerScreen";
import { customersScreen } from "./customersScreen";
import { lastPurchaseText } from "./lastPurchaseText";

const now = new Date(seededAt);
const today = seededAt.slice(0, 10);
let books: Books;
let payments: All<"account_payment">;
let parts: All<"account_imputation">;

// One payment in ten is given back, some in two parts, the same day or not.
const giveBack = async (): Promise<void> => {
  const back = parts
    .filter((_, index) => index % 10 === 0)
    .flatMap(({ payment_id, sale_id }, index) =>
      [today, index % 2 ? today : "2026-12-15"].map((day, part) => ({
        ...{ id: `back-${payment_id}-${part}`, payment_id, sale_id, day },
        ...{ amount_cents: 100_000 * (part + 1), created_at: `${day}T1${part}:00:00.000Z` },
      })),
    );
  await books.db.insertInto("account_refund").values(back).execute();
};

beforeAll(async () => {
  books = await yearBooks();
  parts = await books.db.selectFrom("account_imputation").selectAll().orderBy("sale_id").execute();
  await giveBack();
  payments = await books.db.selectFrom("account_payment").selectAll().execute();
}, 60_000);

const lastOf = (days: string[]): string | undefined => [...days].sort().at(-1);

const daysOf = (id: string): Pick<CustomerSummary, "lastPurchase" | "daysWithoutPaying"> => {
  const bought = books.sale.filter((sale) => sale.customer_id === id && sale.voided_at === null);
  const settled = new Set(parts.filter(({ is_settled }) => is_settled === 1).map(({ sale_id }) => sale_id));
  const keeps = (saleId: string): boolean =>
    (books.linesOf.get(saleId) ?? []).some(
      (line) => line.quantity_milli > (books.unitsBack.get(line.id) ?? 0),
    );
  const [oldest] = bought
    .filter((sale) => !settled.has(sale.id) && keeps(sale.id))
    .map(({ day }) => day)
    .sort();
  const paid = payments.filter(({ customer_id }) => customer_id === id).map(({ day }) => day);
  return {
    lastPurchase: lastPurchaseText(lastOf(bought.map(({ day }) => day)) ?? null, today),
    daysWithoutPaying: oldest ? daysBetween(lastOf([oldest, ...paid]) as string, today) : null,
  };
};

// In this year each payment is of one purchase, and the ones of the year's money (yearMoneyFixtures) of none.
const purchaseText = (paymentId: string): string => {
  const part = parts.find(({ payment_id }) => payment_id === paymentId);
  if (!part) return "Compra del ";
  const day = books.sale.find(({ id }) => id === part.sale_id)?.day as string;
  return `Compra del ${dayMonth(day)}${part.is_settled ? "" : " (en parte)"}`;
};

const backTexts = [
  "",
  ". Se devolvieron $ 3.000 el 16/12",
  ". Se devolvieron $ 2.000 el 15/12. Se devolvieron $ 1.000 el 16/12",
];

const paymentFigures = (id: string, back: All<"account_refund">): AccountPayment[] =>
  payments
    .filter(({ customer_id }) => customer_id === id)
    .map((payment) => {
      const days = back.filter(({ payment_id }) => payment_id === payment.id).map(({ day }) => day);
      return {
        ...{
          date: dayMonth(payment.day),
          amount: payment.amount_cents / 100,
          method: payment.payment_method,
        },
        covered: `${purchaseText(payment.id)}${backTexts[new Set(days).size]}`,
      };
    });

const sorted = (list: AccountPayment[]): string[] => list.map((each) => JSON.stringify(each)).sort();

it("RF-CC-02, RF-CC-04, RF-CC-06: the list and the debts of Vender", async () => {
  const owed = await owedBy(books);
  const { customers } = await customersScreen(books.db, now);
  const debts = await customerDebts(books.db, now);
  expect(customers.filter(({ debt }) => debt > 0).length).toBeGreaterThan(10);
  for (const { id, debt, lastPurchase, daysWithoutPaying } of customers) {
    expect({ id, debt }).toEqual({ id, debt: owed.get(id) ?? 0 });
    expect(debts[id]).toBe(debt);
    expect({ id, lastPurchase, daysWithoutPaying }).toEqual({ id, ...daysOf(id) });
  }
});

it("RF-CC-04, RF-CC-05, RF-VE-08: each customer's account and its payments", async () => {
  const { customers } = await customersScreen(books.db, now);
  const back = await books.db.selectFrom("account_refund").selectAll().execute();
  for (const customer of customers) {
    const { account } = (await customerScreen(books.db, now, customer.id)) as CustomerData;
    expect(account.customer).toEqual(customer);
    expect(sorted(account.payments)).toEqual(sorted(paymentFigures(customer.id, back)));
  }
});
