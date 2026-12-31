// RF-GE-14: the box of each value, where «Guardar cambios» takes the cursor when it is not valid.
import type { AdminPublicId } from "@shared/admin/publicSettings";
import type { ParamId } from "@shared/admin/types";

export const boxIds = {
  param: (id: ParamId): string => `param-${id}`,
  publicData: (id: AdminPublicId): string => `public-${id}`,
  keeping: (id: "years" | "checkDays"): string => `keeping-${id}`,
  day: (day: number): string => `day-${day}`,
};
