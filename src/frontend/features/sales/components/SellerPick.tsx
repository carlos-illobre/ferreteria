// CU-10 RF-VE-20
import type { JSX } from "preact";
import { Select } from "@modules/ui-kit/client/ui/index";
import { useSales } from "../useSales";
import styles from "./SalesTools.module.css";

const everybody = { value: "", label: "Todos los vendedores" };

// The sales of one person; offered only when more than one sold that day.
export const SellerPick = (): JSX.Element | null => {
  const { sellers, seller, chooseSeller } = useSales();
  if (!sellers.value.length) return null;
  return (
    <div class={styles.seller}>
      <Select
        label="Quién vendió"
        options={[everybody, ...sellers.value.map(({ id, name }) => ({ value: id, label: name }))]}
        value={seller.value?.id ?? ""}
        onChange={(id) => chooseSeller(id || null)}
      />
    </div>
  );
};
