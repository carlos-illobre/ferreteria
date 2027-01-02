// RF-VE-19: the sales from before get who charged them from Actividad, only when it says it for certain, and the log stays as
// it was (RF-AU-13).
import { expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import { verifyChain } from "@modules/audit/server/verifyChain";
import { ids } from "./sellFixtures";
import { onStart } from "./onStart";
import { charge, loadPaper, other, recordAnyway, sendKept, twoSellers, whoOf } from "./whoSoldFixtures";

const [kept, doubtful] = ["019413f0-0000-7000-8000-0000000000a1", "019413f0-0000-7000-8000-0000000000a2"];

// As the version before left them, and the server started again.
const forgotten = ({ db }: TestApp) =>
  db.updateTable("sale").set({ charged_by: null, loaded_by: null }).execute();
const started = async ({ db, filesDir }: TestApp): Promise<void> => {
  const listening = await onStart({ db, filesDir, clock: () => new Date() });
  await listening();
};
const logOf = async ({ db }: TestApp) => [
  await db.selectFrom("audit_entry").selectAll().orderBy("seq").execute(),
  await db.selectFrom("audit_head").selectAll().execute(),
];

it("RF-VE-19: here, without internet, decided by another and on paper, each as it was", async () => {
  const { ana, beto } = await twoSellers();
  const here = await charge(beto);
  const paper = await loadPaper(ana);
  await sendKept(ana, kept);
  await ana.db.updateTable("product").set({ status: "notForSale" }).where("id", "=", ids.wrench).execute();
  await sendKept(beto, doubtful);
  await recordAnyway(ana);
  const all = [here, kept, doubtful, paper];
  const said = await Promise.all(all.map((id) => whoOf(ana, id)));
  expect(said.map((who) => who.charged_by ?? who.loaded_by)).toEqual([
    ...[other, ana.userId, other, ana.userId],
  ]);
  await forgotten(ana);
  const log = await logOf(ana);
  await started(ana);
  expect(await Promise.all(all.map((id) => whoOf(ana, id)))).toEqual(said);
  expect(await logOf(ana)).toEqual(log);
  expect(await verifyChain(ana.db as never)).toMatchObject({ ok: true });
});

it("RF-VE-19: what Actividad does not say for certain stays without a name", async () => {
  const { ana, beto } = await twoSellers();
  const [gone, stranger, refused] = [await charge(beto), await charge(beto), await charge(beto)];
  await forgotten(ana);
  const entryOf = async (id: string) =>
    (
      await ana.db
        .selectFrom("audit_target")
        .select("entry_id")
        .where("target_id", "=", id)
        .executeTakeFirst()
    )?.entry_id as string;
  // Expired (RF-AU-15), of somebody this database does not have, and of a charge that was not done.
  await ana.db.deleteFrom("audit_target").where("target_id", "=", gone).execute();
  const change = (id: string) => ana.db.updateTable("audit_entry").where("id", "=", id);
  await change(await entryOf(stranger))
    .set({ user_id: "nobody" })
    .execute();
  await change(await entryOf(refused))
    .set({ outcome: "rejected" })
    .execute();
  await started(ana);
  for (const id of [gone, stranger, refused])
    expect(await whoOf(ana, id)).toEqual({ charged_by: null, loaded_by: null });
});

it("RF-VE-19: a void by another says nothing of who sold, and who is known already is not touched", async () => {
  const { ana, beto } = await twoSellers();
  const [voided, known] = [await charge(beto), await charge(beto)];
  const body = JSON.stringify({ saleId: voided, reason: "Error", moneyBack: [], isMoneyBack: null });
  const headers = { "Content-Type": "application/json" };
  expect((await ana.request("/api/sales/void", { method: "POST", body, headers })).status).toBe(200);
  await ana.db.updateTable("sale").set({ charged_by: null }).where("id", "=", voided).execute();
  await ana.db.updateTable("sale").set({ charged_by: ana.userId }).where("id", "=", known).execute();
  await started(ana);
  expect([await whoOf(ana, voided), await whoOf(ana, known)]).toMatchObject([
    { charged_by: other },
    { charged_by: ana.userId },
  ]);
});
