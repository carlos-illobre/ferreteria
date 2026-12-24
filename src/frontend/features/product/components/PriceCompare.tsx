// CU-07 RF-PR-05 RF-PR-09
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Help, MiniStat } from "@modules/ui-kit/client/ui/index";
import { useProductRecord } from "../useProductRecord";
import styles from "./card.module.css";

// RF-PR-09, RF-PR-05: the price the supplier suggests and the last one put by hand, to compare.
export const PriceCompare = (): JSX.Element | null => {
  const { product } = useProductRecord().file.value;
  const { supplierSuggestedPrice: suggested, lastManualPrice: manual, supplier } = product;
  if (suggested === null && !manual) return null;
  return (
    <div class={styles.compare}>
      {suggested !== null && (
        <MiniStat
          label={`Sugerido por ${supplier}`}
          help={
            <Help title="Precio del proveedor">
              El precio de venta al público que sugiere el proveedor en su lista. Sirve para comparar: si el
              nuestro queda muy por encima, conviene revisar el porcentaje.
            </Help>
          }
        >
          <span class={`${text.row} ${text.num}`}>{formatMoney(suggested)}</span>
        </MiniStat>
      )}
      {manual && (
        <MiniStat
          label="Último a mano"
          help={
            <Help title="Precio a mano">
              La última vez que alguien cambió el precio en la venta. Queda guardado y se vuelve a ofrecer.
            </Help>
          }
        >
          <span class={`${text.row} ${text.num}`}>
            {`${formatMoney(manual.price)} `}
            <span class={text.quieter}>{`· ${manual.date} · ${manual.by}`}</span>
          </span>
        </MiniStat>
      )}
    </div>
  );
};
