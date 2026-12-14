// CU-07 RF-PR-05 RF-PR-09
import type { ComponentChildren, JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Help } from "@lib/ui/index";
import { useProduct } from "../useProduct";
import styles from "./card.module.css";
import price from "./PriceCard.module.css";

interface BoxProps {
  label: string;
  help: ComponentChildren;
  children: ComponentChildren;
}

const Box = ({ label, help, children }: BoxProps): JSX.Element => (
  <div class={styles.box}>
    <span class={`${price.compareHead} ${price.quieter}`}>
      {label}
      {help}
    </span>
    <span class={price.value}>{children}</span>
  </div>
);

// RF-PR-09, RF-PR-05: the price the supplier suggests and the last one put by hand, to compare.
export const PriceCompare = (): JSX.Element | null => {
  const { product } = useProduct().file.value;
  const { supplierSuggestedPrice: suggested, lastManualPrice: manual, supplier } = product;
  if (suggested === null && !manual) return null;
  return (
    <div class={price.compare}>
      {suggested !== null && (
        <Box
          label={`Sugerido por ${supplier}`}
          help={
            <Help title="Precio del proveedor">
              El precio de venta al público que sugiere el proveedor en su lista. Sirve para comparar: si el
              nuestro queda muy por encima, conviene revisar el porcentaje.
            </Help>
          }
        >
          {formatMoney(suggested)}
        </Box>
      )}
      {manual && (
        <Box
          label="Último a mano"
          help={
            <Help title="Precio a mano">
              La última vez que alguien cambió el precio en la venta. Queda guardado y se vuelve a ofrecer.
            </Help>
          }
        >
          {`${formatMoney(manual.price)} `}
          <span class={price.quieter}>{`· ${manual.date} · ${manual.by}`}</span>
        </Box>
      )}
    </div>
  );
};
