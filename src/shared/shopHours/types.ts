// The shop's hours as Administración saves them (RF-CF-04).
import type { InferOutput } from "valibot";
import type { saveShopHoursSchema } from "./schemas";

export type SaveShopHours = InferOutput<typeof saveShopHoursSchema>;

// A day changed: Monday = 0, and its hours or null when it does not open.
export type ChangedDay = Extract<SaveShopHours, { changed: unknown }>["changed"][number];
