// RNF-30: the sheets an account has waiting to be read, over all its devices. They are read one at a time (sheetApart), so
// past sheetsPerAccount it is asked to wait (429 too_many_sheets), and the others' sheets have their turn.
import { ApiError } from "@modules/request-guard/server/apiError";
import { securityLimits } from "@shared/security/securityLimits";

const waiting = new Map<string, number>();

const change = (userId: string, by: 1 | -1): void => {
  const count = (waiting.get(userId) ?? 0) + by;
  if (count) waiting.set(userId, count);
  else waiting.delete(userId);
};

export const sheetOfAccount = async <Read>(userId: string, read: () => Promise<Read>): Promise<Read> => {
  if ((waiting.get(userId) ?? 0) >= securityLimits.sheetsPerAccount)
    throw new ApiError(429, "too_many_sheets", "Too many sheets waiting: try again in a while.");
  change(userId, 1);
  try {
    return await read();
  } finally {
    change(userId, -1);
  }
};
