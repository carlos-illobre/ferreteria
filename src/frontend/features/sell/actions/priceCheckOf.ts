// RF-PR-13: whether the prices on screen are still the server's, before charging.
import { isCutHere } from "@domain/Offline/isCutHere";
import { serverContact } from "@domain/Offline/serverContact";
import { HttpError } from "@lib/http/HttpError";
import type { ChargeSale, PriceCheck } from "@shared/sell/types";
import { checkPrices } from "../api";

// RF-SC-07: a sale the device keeps does not wait for longer.
const longestMs = 3000;
const unknown: PriceCheck = { newPrices: [], approval: null };

// RF-PR-13: the products the server prices otherwise, or its signed approval of the prices shown, which the charge
// carries. Without its answer the charge goes on, and the server checks them again when it arrives; but a new
// version (RF-GE-04) keeps the sale on screen for «Actualizar».
const ask = async (sale: ChargeSale): Promise<PriceCheck | null> => {
  try {
    return await checkPrices({ lines: sale.lines });
  } catch (error) {
    return error instanceof HttpError && error.kind === "oldVersion" ? null : unknown;
  }
};

const tooLong = (): Promise<PriceCheck> =>
  new Promise((resolve) => setTimeout(() => resolve(unknown), longestMs));

// isKept: the device keeps the sale, so without an answer it goes on with its own prices, at once in a cut.
export const priceCheckOf = async (sale: ChargeSale, isKept: boolean): Promise<PriceCheck | null> => {
  // Without the key, in a cut it is about to be refused: nobody waits for long to hear it.
  if (!isKept) return isCutHere() ? Promise.race([ask(sale), tooLong()]) : ask(sale);
  return serverContact.isCut.peek() ? unknown : Promise.race([ask(sale), tooLong()]);
};
