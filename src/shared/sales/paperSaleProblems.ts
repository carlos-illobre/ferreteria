// RF-VE-05: what a paper sale lacks before it can be saved.
import type { Customer, PaymentMethodId } from "../sell/types";

export interface PaperSaleCheck {
  // Each product written, with the price noted (0: none).
  lines: { product: string; price: number }[];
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

// A product without its price; on account, a customer who can take it.
export const paperSaleProblems = ({ lines, paymentMethod, customer }: PaperSaleCheck): string[] => {
  const written = lines.filter(({ product }) => product.trim() !== "");
  const problems = written.filter(({ price }) => !price).map(() => "falta el precio");
  const isOnAccount = written.length > 0 && paymentMethod === "account";
  return isOnAccount ? [...problems, ...accountProblem(customer)] : problems;
};
