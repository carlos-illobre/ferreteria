// RF-RS-21: the amounts of a row, however a sheet separates them. It throws what is not an amount, to say it.
import { typedHundredths } from "./typedHundredths";

export const readAmounts = (typed: string): number[] =>
  typed
    .replaceAll("$", " ")
    .split(/[\s;]+/)
    .filter(Boolean)
    .map((one) => {
      const cents = typedHundredths(one);
      if (cents === null) throw new Error(`Hay un importe que no se entiende: «${one}».`);
      return cents;
    });
