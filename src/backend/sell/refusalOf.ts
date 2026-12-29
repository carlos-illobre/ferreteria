// The code a check refuses with; undefined when it lets it through. A failure of the server is thrown.
import { ApiError } from "@modules/request-guard/server/apiError";

export const refusalOf = async (check: Promise<unknown>): Promise<string | undefined> => {
  try {
    await check;
    return undefined;
  } catch (error) {
    if (error instanceof ApiError) return error.code;
    throw error;
  }
};
