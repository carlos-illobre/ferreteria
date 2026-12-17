// ADR-0022 §4, ADR-0029 §1, RF-VE-01: what a product search looks in, the same on the server and on every
// screen: name, brand, code and presentation, folded. A part the product does not have is left out.
import { foldSearchText } from "./foldSearchText";

export interface SearchedProduct {
  name: string;
  brand: string | null;
  code: string | null;
  presentation: string | null;
}

export const productSearchText = ({ name, brand, code, presentation }: SearchedProduct): string =>
  foldSearchText([name, brand, code, presentation].filter((part) => part !== null).join(" "));
