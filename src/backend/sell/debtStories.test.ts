// RF-CC-04, RF-CC-05, RF-VE-08: the life of a customer's account, at random: purchases of every kind, lists, orders,
// payments, returns and voids. After each step the server owes, and keeps of what was paid by each means, what a book
// kept by hand says, to the peso; and so the cash of each day, with what is sold at the counter, and its cash register, left
// open, opened and closed by itself or by a person (RF-VE-13). A seed that fails
// fails again: the message has it, with its last steps.
import { afterEach, expect, it, vi } from "vitest";
import { daysGoBy } from "@backend/app/sureClockFixtures";
import { seededAt } from "@backend/app/seededApp";
import type { Means } from "./cashBookFixtures";
import { DebtBook, type BookLine } from "./debtBookFixtures";
import { debtShop, type DebtShop } from "./debtShopFixtures";
import { counterSteps } from "./counterStepsFixtures";
import { registerSteps, sameRegisters } from "./registerStepsFixtures";
import { ids, line } from "./sellFixtures";

const lists = { [ids.wrench]: 9420.1, [ids.superglue]: 7250.4 };
const products = Object.keys(lists);

// Mulberry32: the same numbers for the same seed.
const randomOf = (seed: number) => {
  let state = seed;
  return (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
};

interface Story {
  shop: DebtShop;
  book: DebtBook;
  pick: <T>(from: readonly T[]) => T;
  // The minute it is.
  now: string;
}

const boughtLine = ({ book, pick }: Story, isByHand: boolean): BookLine => {
  const productId = pick(products);
  // Vender offers it for a product with no discount of its own.
  const offer = book.discount[productId] ? 0 : book.offered;
  return {
    accepted: !isByHand && offer ? pick([null, offer, offer]) : null,
    ...{ productId, left: pick([1, 2, 3, 0.5, 2.35, 7.125]), listThen: book.list[productId] as number },
    ...{ price: isByHand ? pick([12_000, 999.99, 87_654.32]) : null, markup: pick([0, 30, 50]) },
  };
};

// The discount the device sends moves nothing of what is owed by hand.
const chargeLineOf = ({ book, pick }: Story, bought: BookLine) => {
  const isMadeUp = bought.price !== null && !book.discount[bought.productId];
  const supplierDiscount = isMadeUp ? pick([null, 33]) : bought.accepted;
  const { productId, left: quantity, price: manualPrice, markup } = bought;
  const priced = line(productId, { quantity, manualPrice, markup, supplierDiscount });
  return { ...priced, unitPrice: book.priceToday(bought) };
};

const steps: ((story: Story) => Promise<string>)[] = [
  async (story) => {
    const bought = story
      .pick([[true], [false], [true, false, true]])
      .map((byHand) => boughtLine(story, byHand));
    story.book.cash.registers.sale(story.now);
    const id = await story.shop.buy(bought.map((each) => chargeLineOf(story, each)));
    story.book.buy(id, bought);
    return `buys ${JSON.stringify(bought)}`;
  },
  async (story) => {
    const bought = boughtLine(story, true);
    const { productId, left: quantity, price } = bought;
    story.book.cash.registers.sale(story.now);
    story.book.buy(
      await story.shop.buyOnPaper({ productId, quantity, price: price as number }, story.now.slice(0, 10)),
      [bought],
    );
    return `on paper ${JSON.stringify(bought)}`;
  },
  // Made without internet a moment before a list, it arrives after it.
  async (story) => {
    const bought = boughtLine(story, true);
    const sent = chargeLineOf(story, bought);
    const madeAt = new Date(Date.parse(story.now) - 30_000).toISOString();
    const list = await (steps[3] as (typeof steps)[number])(story);
    story.book.cash.registers.sale(madeAt);
    story.book.buy(await story.shop.buyOffline(sent, madeAt), [bought]);
    return `offline ${JSON.stringify(bought)}, after ${list}`;
  },
  async ({ shop, book, pick, now }) => {
    const productId = pick(products);
    const price = (lists[productId] as number) * pick([1, 1.5, 0.8, 2.25, 1.1]);
    await shop.importList({ productId, price, at: now });
    book.list[productId] = Math.round(price * 10_000) / 10_000;
    return `list ${productId.slice(-3)} ${price}`;
  },
  async ({ shop, book, pick }) => {
    const [productId, discount] = [pick(products), pick([0, 10, 25, 40])];
    await shop.order(productId, discount);
    book.discount[productId] = discount;
    book.offered = discount;
    return `order ${productId.slice(-3)} ${discount} %`;
  },
  async ({ shop, book, pick }) => {
    const amount = Math.round(book.debt() * pick([0.2, 0.5, 0.9, 1]) * 100) / 100;
    if (amount < 1) return "nothing to pay";
    const means = pick(["cash", "mp", "transfer"] as const);
    await shop.pay(amount, means);
    book.pay(amount, means);
    return `pays ${amount} by ${means}`;
  },
  async ({ shop, book, pick }) => {
    if (!book.purchases.length) return "nothing to bring back";
    // One paid in part is where most can go wrong: half of the times.
    const partly = book.purchases.filter((each) => book.paid(each) > 0 && !each.isDone);
    const purchase = pick(pick([book.purchases, partly.length ? partly : book.purchases]));
    const position = pick([...purchase.lines.keys()]);
    const line = purchase.lines[position] as BookLine;
    // As much as is still owed of the purchase: the rest is paid already.
    const unpaid = Math.ceil((book.owes(purchase) / book.priceToday(line)) * 1000) / 1000;
    const quantity = pick([1, 0.5, line.left, line.left + 0.01, unpaid, unpaid]) || 0.001;
    const response = await shop.bringBack(purchase.id, position, quantity);
    expect(response.status).toBe(book.bringBack(purchase, position, quantity) ? 200 : 409);
    return `brings back ${quantity} of ${purchase.id}, line ${position}: ${response.status}`;
  },
  // One of three times, so the account is not left empty.
  async ({ shop, book, pick }) => {
    if (!book.purchases.length || pick([true, true, false])) return "nothing to void";
    // Now and then one voided before, which is refused.
    const voided = book.purchases.filter(({ isVoided }) => isVoided);
    const purchase = pick(pick([book.purchases, voided.length ? voided : book.purchases]));
    const response = await shop.voidSale(purchase.id);
    expect(response.status).toBe(book.void(purchase) ? 200 : 409);
    return `voids ${purchase.id}: ${response.status}`;
  },
  ...[...counterSteps, ...registerSteps].map(
    (step) =>
      ({ shop, book, pick }: Story) =>
        step({ shop, cash: book.cash, pick }),
  ),
];

// Seven steps a day.
const at = (step: number): string =>
  new Date(
    Date.parse("2026-12-16T15:00:00.000Z") + Math.floor(step / 7) * 86_400_000 + step * 60_000,
  ).toISOString();

const agree = async ({ shop, book }: Story, told: string): Promise<void> => {
  expect(Math.abs((await shop.debt()) - book.debt()), told).toBeLessThanOrEqual(1);
  const sameMeans = (found: Record<Means, number>, kept: Record<Means, number>, where: string): void => {
    for (const means of ["cash", "mp", "transfer"] as const)
      expect(Math.abs(found[means] - kept[means]), `${where}, ${means}, ${told}`).toBeLessThanOrEqual(1);
  };
  sameMeans(await shop.kept(), book.kept, "payments");
  for (const [day, held] of Object.entries(book.cash.holds())) sameMeans(await shop.holds(day), held, day);
  await sameRegisters({ shop, cash: book.cash }, told);
};

afterEach(() => vi.restoreAllMocks());

const seeds = Array.from({ length: 12 }, (_, index) => index + 1);

it.each(seeds)("RF-CC-04, RF-CC-05, RF-VE-08, RF-VE-09: story %i", { timeout: 60_000 }, async (seed) => {
  const random = randomOf(seed);
  const pick = <T>(from: readonly T[]): T => from[Math.floor(random() * from.length)] as T;
  const story: Story = { shop: await debtShop(), book: new DebtBook(lists), pick, now: "" };
  const go = daysGoBy(story.shop.app, seededAt);
  const told: string[] = [];
  for (let step = 1; step <= 30; step += 1) {
    story.now = at(step);
    story.book.cash.today = story.now.slice(0, 10);
    story.book.cash.now = story.now;
    go(story.now);
    told.push(await pick(steps)(story));
    await agree(story, `seed ${seed}: ${told.slice(-6).join("\n")}`);
  }
});
