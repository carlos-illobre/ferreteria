// CU-14 RF-CC-02 RF-CC-06
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Icon, Pill, RowName, Table, TableCell, TableRow } from "@modules/ui-kit/client/ui/index";
import type { CustomerSummary } from "@shared/customers/types";
import { useCustomers } from "../useCustomers";
import { CustomerAvatar } from "./CustomerAvatar";
import { CustomerDebt } from "./CustomerDebt";
import { CustomersEmpty } from "./CustomersEmpty";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./CustomersTable.module.css";

const columns = [
  { label: "Cliente" },
  { label: "Última compra" },
  { label: "Debe hoy", isRight: true },
  { label: "" },
];

// Opening a customer goes to its account.
export const useOpenCustomer = (): ((customer: CustomerSummary) => void) => {
  const navigate = useNavigate();
  return (customer) => navigate(`/customer/${customer.id}`);
};

const Row = ({ customer }: { customer: CustomerSummary }): JSX.Element => {
  const open = useOpenCustomer();
  return (
    <TableRow onClick={() => open(customer)}>
      <TableCell isLead>
        <CustomerAvatar customer={customer} />
        <span class={styles.name}>
          <RowName>{customer.name}</RowName>
          <span class={text.quieter}>{customer.description}</span>
          <span class={`${text.quieter} ${styles.under}`}>{`Última compra: ${customer.lastPurchase}`}</span>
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
export const CustomersTable = (): JSX.Element => {
  const shown = useCustomers().shown.value;
  return (
    <Table
      class={styles.table}
      id="customers-table"
      columns={columns}
      empty={shown.length ? undefined : <CustomersEmpty />}
    >
      {shown.map((customer) => (
        <Row key={customer.id} customer={customer} />
      ))}
    </Table>
  );
};
