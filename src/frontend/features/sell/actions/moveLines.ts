import { viewTransition } from "@lib/motion/viewTransition";

// Lines that come and go slide the others to their place (LinesTable, SellPhone); with «charge», the
// done card turns back into the pay card (SellDesktop, SellPhone).
export const moveLines = (update: () => void, isCharge = false): void =>
  viewTransition(update, { types: isCharge ? ["lines", "charge"] : ["lines"] });
