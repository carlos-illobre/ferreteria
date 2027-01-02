// RF-VE-09, RF-VE-13: a cash register that closed by itself, until somebody counts it: its change is still corrected, and what is loaded
// from paper afterwards is told, on the screen and in its anomaly.
import { afterEach, expect, it, vi } from "vitest";
import { monday, tuesday } from "@backend/app/cashAloneFixtures";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { closedAlone, paperShop, type PaperShop } from "./paperShopFixtures";

afterEach(() => vi.restoreAllMocks());

// What its anomaly says, as the screen shows it.
const told = async ({ app }: PaperShop): Promise<[string, string][]> => {
  const closed = (await shownAnomalies(app)).find(({ title }) => title.startsWith("La caja se cerró sola"));
  return closed?.detail?.type === "facts" ? closed.detail.facts : [];
};

it("RF-VE-13: its change is corrected: what there should be moves with it, in the anomaly too, and the count finds no difference", async () => {
  const all = await closedAlone();
  const answer = await all.act("changeOpening", { day: monday, change: 12_000 });
  expect(await answer.json()).toMatchObject({
    ...{ opening: { change: 12_000, isAutomatic: true }, close: null },
    uncounted: { time: "10:00", expected: 15_000, late: null },
  });
  expect(await told(all)).toEqual(
    expect.arrayContaining([
      ["Tendría que haber", "$ 15.000"],
      ["Efectivo", "$ 15.000"],
    ]),
  );
  expect((await all.close(monday, 15_000)).differences).toEqual([]);
});

it("RF-VE-13: corrected once something arrived later, each amount stays where it was", async () => {
  const all = await closedAlone();
  all.at(tuesday, "09:30");
  await all.note(monday, 700);
  await all.act("changeOpening", { day: monday, change: 1000 });
  expect((await all.day(monday)).uncounted).toMatchObject({
    expected: 4000,
    late: { count: 1, amounts: [{ paymentMethod: "cash", amount: 700 }] },
  });
  expect((await all.close(monday, 4700)).differences).toEqual([]);
});

it("RF-VE-05: what is loaded from paper after it closed is told", async () => {
  const all = await closedAlone();
  all.at(tuesday, "09:30");
  await all.note(monday, 700);
  const late = { count: 1, amounts: [{ paymentMethod: "cash", amount: 700 }] };
  expect((await all.day(monday)).uncounted).toMatchObject({ expected: 3000, late });
  expect(await told(all)).toEqual(
    expect.arrayContaining([
      ["Tendría que haber", "$ 3.000"],
      ["Llegó después", "1 venta · $ 700"],
    ]),
  );
  await all.note(monday, 300);
  expect(await told(all)).toContainEqual(["Llegaron después", "2 ventas · $ 1.000"]);
});

it("RF-VE-05: with all its sales loaded on another day, it does not say there were none", async () => {
  const all = await paperShop();
  all.at(monday, "08:30");
  await all.act("open", { day: monday, time: "08:30", change: 0 });
  all.at(tuesday, "09:00");
  await all.note(monday, 3000);
  await all.note(tuesday, 500);
  expect((await all.day(monday)).uncounted).toMatchObject({
    closedWith: "paper",
    expected: 3000,
    late: null,
  });
  const facts = await told(all);
  expect(facts[0]).toEqual([
    "Se cerró",
    "A la hora en que se abrió: sus ventas se cargaron otro día, en papel · lun\u00a021/12\u00a008:30",
  ]);
});
