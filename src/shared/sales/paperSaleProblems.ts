// RF-VE-05: what a paper sale lacks before it can be saved.
import type { Customer, PaymentMethodId } from "../sell/types";

export interface PaperSaleCheck {
  // Each product written, whether it was picked from the list, and the quantity and price noted (0: none).
  lines: { product: string; isPicked: boolean; quantity: number; price: number }[];
  paymentMethod: PaymentMethodId;
  customer: Customer | null;
}

// RF-VE-04: on account only with a customer who can take it.
const accountProblem = (customer: Customer | null): string[] => {
  if (customer?.canUseAccount) return [];
  return [
    customer ? `«${customer.name}» no puede llevar a cuenta` : "para cuenta corriente, elegí el cliente",
  ];
};

type Line = PaperSaleCheck["lines"][number];

// RF-VE-06: only a product of the list is sold.
const lineProblems = ({ isPicked, quantity, price }: Line): string[] => [
  ...(isPicked ? [] : ["elegí el producto de la lista"]),
  ...(quantity ? [] : ["falta la cantidad"]),
  ...(price ? [] : ["falta el precio"]),
];

// A product picked, with its quantity and its price; on account, a customer who can take it.
export const paperSaleProblems = ({ lines, paymentMethod, customer }: PaperSaleCheck): string[] => {
  const written = lines.filter(({ product }) => product.trim() !== "");
  const problems = written.flatMap(lineProblems);
  const isOnAccount = written.length > 0 && paymentMethod === "account";
  return isOnAccount ? [...problems, ...accountProblem(customer)] : problems;
};
