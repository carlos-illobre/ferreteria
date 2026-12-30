// RF-GE-13: how much of what was typed in Administración would be lost, also what can not be saved as it is.
import type { Admin } from "./createAdmin";

export const unsavedCount = ({
  pendingCount,
  invalidCount,
}: Pick<Admin, "pendingCount" | "invalidCount">): number => pendingCount.value + invalidCount.value;
