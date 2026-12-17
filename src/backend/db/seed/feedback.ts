// The invented reports of Sugerencias (CU-17) for `pnpm dev:full` and the end-to-end tests: one pending of each
// kind and one done, from the common users, without captures (the seed stores no files).
import type { Kysely } from "kysely";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

const hoursBefore = (clock: Date, hours: number): string =>
  new Date(clock.getTime() - hours * 60 * 60 * 1000).toISOString();

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const [first, second, third] = commonIds.users;
  const report = { from_path: "/count", state: "open" as const };
  await db
    .insertInto("feedback_report")
    .values([
      {
        ...report,
        id: "00000000-0000-7000-8000-000000001701",
        kind: "idea",
        message: "Que en Inventario se pueda pasar al siguiente sugerido sin guardar.",
        from_title: "Inventario",
        user_id: second,
        created_at: hoursBefore(clock, 2),
      },
      {
        ...report,
        id: "00000000-0000-7000-8000-000000001702",
        kind: "error",
        message: "La planilla nueva se importó, pero los precios parecen sin IVA.",
        from_title: "Planillas",
        from_path: "/lists",
        user_id: third,
        created_at: hoursBefore(clock, 26),
      },
      {
        ...report,
        id: "00000000-0000-7000-8000-000000001703",
        kind: "idea",
        state: "done",
        message: "Que al buscar aparezca primero lo que más se vende.",
        from_title: "Productos",
        from_path: "/catalog",
        user_id: first,
        created_at: hoursBefore(clock, 50),
      },
    ])
    .execute();
};
