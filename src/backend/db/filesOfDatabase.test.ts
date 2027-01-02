// RF-CF-33: the files a database names, of this version and of one from before some tables existed.
import { expect, it } from "vitest";
import { nameAsLogo } from "@backend/app/fileOwnerFixtures";
import type { TestApp } from "@backend/app/testApp";
import { openDatabase } from "./dialect";
import { filesOfDatabase } from "./filesOfDatabase";
import { migrate } from "./migrate";
import { migrationFiles } from "./migrationFiles";

it("RF-CF-33: a table it does not have names none; the others, as the folder has them", async () => {
  const empty = openDatabase(":memory:");
  expect([...(await filesOfDatabase(empty))]).toEqual([]);
  await empty.destroy();
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  await nameAsLogo({ db } as TestApp, "abc");
  await db
    .insertInto("ai_example")
    .values({ id: "uno", kind: "receipt", answer: null, created_at: "2026-12-16T15:00:00.000Z" })
    .execute();
  expect([...(await filesOfDatabase(db))].sort()).toEqual(["abc.webp", "ai-examples/uno.webp"]);
  await db.destroy();
});
