// CU-14 RF-CC-01 RF-CC-02 RF-US-22
import type { JSX } from "preact";
import { Button, Empty } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useCustomers } from "../useCustomers";
import text from "@modules/ui-kit/client/theme/text.module.css";

// Nobody yet, or nobody with that name: then it offers to add them. On the computer it goes in the table's card.
export const CustomersEmpty = (): JSX.Element => {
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
      {query && canDo("customers.edit") && (
        <Button variant="soft" size="sm" icon="user-plus" onClick={() => (customers.isAdding.value = true)}>
          Cargarlo como cliente
        </Button>
      )}
    </Empty>
  );
};
