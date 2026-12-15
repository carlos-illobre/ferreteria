// CU-14 RF-CC-01 RF-CC-02
import type { JSX } from "preact";
import { Button, Empty, Icon, useViewport } from "@lib/ui/index";
import { useCustomers } from "../useCustomers";
import text from "./customersText.module.css";
import styles from "./CustomersDesktop.module.css";

// Nobody yet, or nobody with that name: then it offers to add them (docs/ux/maqueta customers.html emptyHtml).
const Content = (): JSX.Element => {
  const customers = useCustomers();
  const query = customers.query.value.trim();
  if (!customers.customers.value.length)
    return (
      <Empty icon="users" title="Todavía no hay clientes">
        <div class={text.quiet}>Cargá a quien pueda llevar y pagar después.</div>
      </Empty>
    );
  return (
    <Empty icon="search-x" title={query ? `No hay ningún «${query}»` : "No hay clientes con ese filtro"}>
      {query && (
        <Button variant="soft" size="sm" onClick={() => (customers.isAdding.value = true)}>
          <Icon name="user-plus" size="s" />
          Cargarlo como cliente
        </Button>
      )}
    </Empty>
  );
};

export const CustomersEmpty = (): JSX.Element =>
  useViewport().isPhone.value ? (
    <Content />
  ) : (
    <div class={styles.box}>
      <Content />
    </div>
  );
