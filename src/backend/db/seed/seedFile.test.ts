// The invented data of `pnpm dev:full` and the end-to-end tests (plan B2, ADR-0046).
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chargeTotal } from "@shared/sell/chargeTotal";
import { openDatabase } from "../dialect";
import { commonIds } from "./commonIds";
import { seedFile } from "./seedFile";

const clock = new Date("2026-12-16T15:00:00.000Z");
const newFile = (): string => join(mkdtempSync(join(tmpdir(), "ferrebress-seed-")), "data", "seed.db");

const read = async (file: string): Promise<{ users: number; products: number; stock: number[] }> => {
  const db = openDatabase(file);
  const users = await db.selectFrom("authorized_user").select("email").execute();
  const products = await db.selectFrom("product").select(["id", "stock_milli", "is_counted"]).execute();
  const counts = await db.selectFrom("stock_movement").select("stock_after_milli").execute();
  await db.destroy();
  return {
    users: users.length,
    products: products.length,
    stock: counts.map((row) => row.stock_after_milli),
  };
};

describe("seedFile", () => {
  it("plan B2: a new file gets the three invented users, the suppliers' products and their counts", async () => {
    const file = newFile();
    await seedFile(file, clock);
    expect(await read(file)).toEqual({ users: 3, products: 10, stock: [7000, 3000, 0, 12000, 85500] });
  });

  it("RF-US-03, ADR-0047 §6: the first user has both fixed roles and all the business, the others «Mostrador»", async () => {
    const file = newFile();
    await seedFile(file, clock);
    const db = openDatabase(file);
    const held = await db.selectFrom("user_role").select(["user_id", "role_id"]).orderBy("role_id").execute();
    const counter = await db
      .selectFrom("role_permission")
      .select("permission")
      .where("role_id", "=", commonIds.roles.counter)
      .orderBy("permission")
      .execute();
    const business = await db
      .selectFrom("role_permission")
      .select("permission")
      .where("role_id", "=", commonIds.roles.business)
      .execute();
    await db.destroy();
    const [first, second, third] = commonIds.users;
    expect(held).toEqual([
      { user_id: first, role_id: commonIds.roles.business },
      { user_id: second, role_id: commonIds.roles.counter },
      { user_id: third, role_id: commonIds.roles.counter },
      { user_id: first, role_id: "admin" },
      { user_id: first, role_id: "superAdmin" },
    ]);
    expect(counter.map(({ permission }) => permission)).toEqual(["products.view", "sell.charge"]);
    expect(business.map(({ permission }) => permission)).toHaveLength(20);
    expect(business.map(({ permission }) => permission)).not.toContain("params.edit");
  });

  it("plan B2: a file that already has users is left as it is", async () => {
    const file = newFile();
    await seedFile(file, clock);
    await seedFile(file, clock);
    expect((await read(file)).users).toBe(3);
  });

  it("RF-IN-02: a product never counted has no stock movement and is not counted", async () => {
    const file = newFile();
    await seedFile(file, clock);
    const db = openDatabase(file);
    const tape = await db
      .selectFrom("product")
      .select(["is_counted", "search_text"])
      .where("id", "=", commonIds.products.tape)
      .executeTakeFirstOrThrow();
    await db.destroy();
    expect(tape).toEqual({
      is_counted: 0,
      search_text: "cinta aisladora 3m temflex 1550 azul 20 m 3m 3melaiuh0464 rollo 20 m",
    });
  });

  it("RF-PR-06: each sale of Ventas del día charges its lines' sum rounded up to the $ 1000 multiple", async () => {
    const file = newFile();
    await seedFile(file, clock);
    const db = openDatabase(file);
    const sales = await db
      .selectFrom("sale")
      .select(["id", "total_cents"])
      .where("id", "like", "%-5a1e%")
      .execute();
    const lines = await db
      .selectFrom("sale_line")
      .select(["sale_id", "quantity_milli", "unit_price_e4"])
      .execute();
    await db.destroy();
    const sumOf = (saleId: string): number =>
      lines
        .filter((line) => line.sale_id === saleId)
        .reduce((sum, line) => sum + (line.quantity_milli / 1000) * (line.unit_price_e4 / 10_000), 0);
    expect(sales.length).toBeGreaterThan(0);
    for (const sale of sales) expect(sale.total_cents / 100).toBe(chargeTotal(sumOf(sale.id), 0, 1000).total);
  });

  it("RF-US-28: the invented users have the names of their Google accounts", async () => {
    const file = newFile();
    await seedFile(file, clock);
    const db = openDatabase(file);
    const users = await db
      .selectFrom("authorized_user")
      .select("name")
      .orderBy("created_at")
      .orderBy("id")
      .execute();
    await db.destroy();
    expect(users.map(({ name }) => name)).toEqual([
      "Usuario de prueba 1",
      "Usuario de prueba 2",
      "Usuario de prueba 3",
    ]);
  });
});
