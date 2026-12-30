// CU-14 RF-CC-02 RF-CC-07
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Columns, Help, SearchField, Toolbar } from "@modules/ui-kit/client/ui/index";
import { useCustomers } from "../useCustomers";
import { CustomersTable } from "./CustomersTable";
import { DebtSide } from "./DebtSide";
import { FilterChips } from "./FilterChips";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./CustomersDesktop.module.css";

const WhoHelp = (): JSX.Element => (
  <Help title="Quiénes están acá" width={340}>
    <p>
      Acá están los clientes que pueden <b>llevar y pagar después</b> (cuenta corriente).
    </p>
    <p>
      También podés cargar a una empresa que paga en el momento y pide <b>Factura A</b>: en cada venta la
      elegís y la factura sale sola. Esos no pueden llevar a cuenta.
    </p>
    <p>Al resto no hace falta cargarlo: queda como «Cliente de mostrador».</p>
    <p>Tocá un cliente para ver qué se llevó y cobrarle.</p>
  </Help>
);

const Tools = (): JSX.Element => {
  const shown = useCustomers().shown.value.length;
  return (
    <Toolbar count={shown ? countText(shown, "cliente") : ""}>
      <FilterChips />
    </Toolbar>
  );
};

// The customers on the left; on the right, how much they owe in all and who owes the most.
export const CustomersDesktop = (): JSX.Element => {
  const customers = useCustomers();
  return (
    <Columns side={<DebtSide />} mainRows="auto auto minmax(0, 1fr)">
      <div class={styles.row}>
        <SearchField
          size="lg"
          class={text.grow}
          value={customers.query.value}
          placeholder="Buscá un cliente por nombre"
          inputProps={{ controls: "customers-table" }}
          data-shortcut="customers.find"
          data-main-box
          onInput={customers.search}
        />
        <WhoHelp />
      </div>
      <Tools />
      <CustomersTable />
    </Columns>
  );
};
