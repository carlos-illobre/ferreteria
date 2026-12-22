// The shop's hours as Administración saves them (RF-CF-04).
import type { InferOutput } from "valibot";
import type { saveShopHoursSchema } from "./schemas";

export type SaveShopHours = InferOutput<typeof saveShopHoursSchema>;
