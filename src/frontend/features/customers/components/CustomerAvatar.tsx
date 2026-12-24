// CU-14 RF-CC-01
import type { JSX } from "preact";
import { Avatar } from "@modules/ui-kit/client/ui/index";
import type { CustomerSummary } from "@shared/customers/types";
import styles from "./CustomerAvatar.module.css";

// The customer's logo when it has one (only to recognise it in the lists), or its initials.
export const CustomerAvatar = ({ customer }: { customer: CustomerSummary }): JSX.Element =>
  customer.logoUrl ? (
    <img src={customer.logoUrl} alt="" class={styles.logo} />
  ) : (
    <Avatar initials={customer.initials} />
  );
