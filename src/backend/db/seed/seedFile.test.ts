// The invented data of `pnpm dev:full` and the end-to-end tests (plan B2, ADR-0046).
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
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
  it("RF-US-03: a new file gets the three invented users, the suppliers' products and their counts", async () => {
    const file = newFile();
    await seedFile(file, clock);
    expect(await read(file)).toEqual({ users: 3, products: 10, stock: [7000, 3000, 0, 12000, 85500] });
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
});
