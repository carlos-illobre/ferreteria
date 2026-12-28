// ADR-0058 §5: the accounts taken away before their preferences went with them lose them too.
import { expect, it } from "vitest";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";

const name = "202612281000_settings_removedAccounts";
const before = Object.fromEntries(Object.entries(migrationFiles).filter(([file]) => file !== name));
const at = "2026-12-16T15:00:00.000Z";

it("ADR-0058 §5: the preferences of an account already taken away go; the others stay", async () => {
  const db = openDatabase(":memory:");
  await migrate(db, before);
  for (const [id, removed_at] of [
    ["in", null],
    ["gone", at],
  ] as const) {
    await db
      .insertInto("authorized_user")
      .values({ id, email: `${id}@ejemplo.com`, created_at: at, removed_at })
      .execute();
    await db
      .insertInto("user_preference")
      .values({ user_id: id, is_motion_on: 1, palette: "steel", color_mode: null, updated_at: at })
      .execute();
  }
  await migrate(db, migrationFiles);
  expect(await db.selectFrom("user_preference").select("user_id").execute()).toEqual([{ user_id: "in" }]);
});
