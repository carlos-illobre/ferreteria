// CU-14 RF-CC-02 RF-CC-07
import type { JSX } from "preact";
import { Help, SearchField } from "@lib/ui/index";
import { useCustomers } from "../useCustomers";
import { CustomersEmpty } from "./CustomersEmpty";
import { CustomersTable } from "./CustomersTable";
import { DebtSide } from "./DebtSide";
import { FilterChips } from "./FilterChips";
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
    <div class={styles.tools}>
      <FilterChips />
      <span class={styles.count}>{shown ? `${shown} clientes` : ""}</span>
    </div>
  );
};

// The customers on the left; on the right, how much they owe in all and who owes the most
// (docs/ux/maqueta/desktop/customers).
export const CustomersDesktop = (): JSX.Element => {
  const customers = useCustomers();
  return (
    <div class={styles.cu}>
      <div class={styles.left}>
        <div class={styles.row}>
          <SearchField
            isLarge
            class={styles.grow}
            value={customers.query.value}
            placeholder="Buscá un cliente por nombre"
            onInput={customers.search}
          />
          <WhoHelp />
        </div>
        <Tools />
        {customers.shown.value.length ? <CustomersTable /> : <CustomersEmpty />}
      </div>
      <DebtSide />
    </div>
  );
};
