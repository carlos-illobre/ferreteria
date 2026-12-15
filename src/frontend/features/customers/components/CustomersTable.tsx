// CU-14 RF-CC-02 RF-CC-06
import type { JSX } from "preact";
import { useNavigate } from "@lib/motion/useNavigate";
import { Icon, Pill, Table, TableCell, TableRow } from "@lib/ui/index";
import type { CustomerSummary } from "@shared/customers/types";
import { useCustomers } from "../useCustomers";
import { CustomerAvatar } from "./CustomerAvatar";
import { CustomerDebt } from "./CustomerDebt";
import text from "./customersText.module.css";
import styles from "./CustomersTable.module.css";

const columns = [
  { label: "Cliente" },
  { label: "Última compra" },
  { label: "Debe hoy", isRight: true },
  { label: "" },
];

// Opening a customer, its name flies into the title of its screen.
export const useOpenCustomer = (): ((customer: CustomerSummary, row: Element) => void) => {
  const customers = useCustomers();
  const navigate = useNavigate();
  return (customer, row) => {
    customers.openId.value = customer.id;
    navigate(`/customer/${customer.id}`, {
      from: () => row.querySelector("[data-row-name]"),
      to: () => document.querySelector("[data-screen-title]"),
    });
  };
};

const Row = ({ customer }: { customer: CustomerSummary }): JSX.Element => {
  const open = useOpenCustomer();
  const isLast = useCustomers().openId.value === customer.id;
  return (
    <TableRow class={styles.row} onClick={(event) => open(customer, event.currentTarget as Element)}>
      <TableCell isLead>
        <CustomerAvatar customer={customer} />
        <span class={styles.name}>
          <span class={text.row} data-row-name data-back-target={isLast || undefined}>
            {customer.name}
          </span>
          <span class={text.quieter}>{customer.description}</span>
        </span>
      </TableCell>
      <TableCell>
        <span class={text.quiet}>{customer.lastPurchase}</span>
      </TableCell>
      <TableCell isRight>
        <CustomerDebt customer={customer} />
      </TableCell>
      <TableCell>
        {customer.isBlocked ? (
          <Pill tone="error" icon="ban">
            Bloqueado
          </Pill>
        ) : (
          <Icon name="chevron-right" size="s" />
        )}
      </TableCell>
    </TableRow>
  );
};

// RF-CC-02: each customer with the last purchase and what they owe today; the blocked ones, marked.
export const CustomersTable = (): JSX.Element => (
  <Table columns={columns} class={styles.wrap}>
    {useCustomers().shown.value.map((customer) => (
      <Row key={customer.id} customer={customer} />
    ))}
  </Table>
);
