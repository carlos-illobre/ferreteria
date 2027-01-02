// Tests only (ADR-0048 §4): a row that points to nothing in a database's file, as only a damage of the file leaves it.
import { sql } from "kysely";
import { openDatabase } from "./dialect";

export const breakReferences = async (file: string): Promise<void> => {
  const broken = openDatabase(file);
  await sql`pragma foreign_keys = off`.execute(broken);
  await broken.insertInto("user_role").values({ user_id: "nadie", role_id: "ninguno" }).execute();
  await broken.destroy();
};
