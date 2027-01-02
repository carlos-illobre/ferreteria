// Tests only (ADR-0046, RF-VE-19): the shop with two people who may do everything, each on their own computer.
import { addSession } from "@backend/app/eventsFixtures";
import { offlineDevice } from "@backend/app/offlineDeviceFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import type { DaySale, SalesDay } from "@shared/sales/types";
import { wrenchSale } from "./offlineSaleFixtures";
import { ids, line, sale } from "./sellFixtures";

export const [, other] = commonIds.users;
export const names = { ana: "Ana Prueba", beto: "Beto Prueba" };
export const today = "2026-12-16";

const shared = async (app: TestApp): Promise<void> => {
  const roles = await app.db.selectFrom("user_role").selectAll().where("user_id", "=", app.userId).execute();
  await app.db.deleteFrom("user_role").where("user_id", "=", other).execute();
  await app.db
    .insertInto("user_role")
    .values(roles.map((role) => ({ ...role, user_id: other })))
    .execute();
};

const nameIt = ({ db }: TestApp, id: string, name: string) =>
  db.updateTable("authorized_user").set({ name }).where("id", "=", id).execute();

// The same server asked from the computer of somebody else.
const asOther = async (app: TestApp): Promise<TestApp> => {
  const cookie = await addSession(app, "computer", other);
  return {
    ...app,
    userId: other,
    request: (path, init = {}) => {
      const headers = new Headers(init.headers);
      for (const [name, value] of Object.entries(cookie)) headers.set(name, value);
      return app.request(path, { ...init, headers });
    },
  };
};

export const twoSellers = async (): Promise<{ ana: TestApp; beto: TestApp }> => {
  const ana = await seededApp();
  await shared(ana);
  await nameIt(ana, ana.userId, names.ana);
  await nameIt(ana, other, names.beto);
  return { ana, beto: await asOther(ana) };
};

const ok = async (answer: Response): Promise<unknown> => {
  if (!answer.ok) throw new Error(`${answer.status}: ${await answer.text()}`);
  return answer.json();
};

export const charge = async (app: TestApp): Promise<string> => {
  const body = postJson(sale([line(ids.wrench)]));
  return ((await ok(await app.request("/api/sell/charge", body))) as { saleId: string }).saleId;
};

export const loadPaper = async (app: TestApp): Promise<string> => {
  const lines = [{ productId: ids.wrench, quantity: 1, price: 9000 }];
  const body = {
    ...{ day: today, reading: null },
    sales: [{ lines, paymentMethod: "cash", invoiceType: "B", customerId: null }],
  };
  const saved = (await ok(await app.request("/api/sales/paper", postJson(body)))) as { saleIds: string[] };
  return String(saved.saleIds[0]);
};

// Kept without internet, each in its turn, and sent once it is back.
export const sendKept = async (app: TestApp, ...saleIds: string[]): Promise<void> => {
  const device = await offlineDevice(app);
  for (const id of saleIds) await device.send(device.seal({ id, data: wrenchSale }));
};

// RF-SC-16: «Registrar igual», of the one that waits.
export const recordAnyway = async (app: TestApp): Promise<void> => {
  const { anomalies } = (await ok(await app.request("/api/anomalies/anomalies?kind=offline"))) as {
    anomalies: { id: string; seen: string[] }[];
  };
  const [waiting] = anomalies;
  await ok(
    await app.request(
      "/api/anomalies/resolve",
      postJson({ id: waiting?.id, way: "main", comment: "", seen: waiting?.seen }),
    ),
  );
};

export const shownSale = async (app: TestApp, id: string): Promise<DaySale | undefined> => {
  const day = (await ok(await app.request(`/api/sales/day?date=${today}`))) as SalesDay;
  return day.sales.find((each) => each.id === id);
};

interface Who {
  charged_by: string | null;
  loaded_by: string | null;
}

export const whoOf = ({ db }: TestApp, id: string): Promise<Who> =>
  db.selectFrom("sale").select(["charged_by", "loaded_by"]).where("id", "=", id).executeTakeFirstOrThrow();
