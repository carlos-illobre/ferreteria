// Whether a payment paid a purchase on account in full (CU-14, RF-CC-05).
import type { Imputation } from "./imputePayment";

// RF-CC-05: less than half a peso left is paid (amounts are typed to the peso); it then leaves the account.
export const isPurchasePaid = ({ debt, paid }: Imputation): boolean => debt - paid < 0.5;
