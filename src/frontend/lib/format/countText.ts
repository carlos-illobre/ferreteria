// «1 factura», «3 facturas», and «0 facturas»: zero takes the plural, as Spanish says it.
import { formatThousands } from "@shared/money/formatThousands";

export interface CountTextOptions {
  // The plural when it is not the word plus «s» («cambios sin guardar», «borradores»).
  many?: string;
  // «1.234 productos» instead of «1234 productos».
  hasThousands?: boolean;
}

export const countText = (count: number, one: string, options: CountTextOptions = {}): string => {
  const figure = options.hasThousands ? formatThousands(count) : String(count);
  return `${figure} ${count === 1 ? one : (options.many ?? `${one}s`)}`;
};
