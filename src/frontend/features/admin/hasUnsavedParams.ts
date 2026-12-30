// RF-GE-13: something typed in Administración would be lost, also what can not be saved as it is.
import type { Admin } from "./createAdmin";

export const hasUnsavedParams = ({
  pendingCount,
  hasInvalid,
}: Pick<Admin, "pendingCount" | "hasInvalid">): boolean => pendingCount.value > 0 || hasInvalid.value;
