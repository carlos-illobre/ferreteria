// CU-11 RF-IN-06 RF-IN-07 RF-IN-10
import type { ComponentChildren, JSX } from "preact";
import { formatDecimal } from "@lib/format/formatDecimal";
import { Icon } from "@lib/ui/index";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { Product } from "@shared/sell/types";
import { useCount } from "../useCount";
import { minText } from "./minText";
import card from "./countCard.module.css";
import text from "./countText.module.css";
import styles from "./Found.module.css";

const Box = ({ label, children }: { label: string; children: ComponentChildren }): JSX.Element => (
  <div class={card.box}>
    <span class={text.quieter}>{label}</span>
    {children}
  </div>
);

// Where it is and its minimum: tapping the box changes them (FB.locMin).
const PlaceBox = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  const place = count.places.value[product.id];
  const location = place?.location;
  return (
    <button
      type="button"
      class={`${card.box} ${styles.loc}`}
      aria-label="Cambiar la ubicación y el mínimo"
      onClick={() => (count.isPlacing.value = true)}
    >
      <span class={`${text.quieter} ${styles.locHead}`}>
        Ubicación
        <Icon name={location ? "pencil" : "plus"} size="s" />
      </span>
      {location ? (
        <span class={`${text.row} ${styles.row}`}>{location}</span>
      ) : (
        <span class={`${text.row} ${styles.row} ${styles.add}`}>Agregar</span>
      )}
      <span class={text.quieter}>{minText(product, place)}</span>
    </button>
  );
};

// What the system says, where it is, how much it sold and when it was last counted.
export const FoundFacts = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  const facts = count.data.facts[product.id];
  const days = count.data.progress.days;
  return (
    <div class={styles.was}>
      <Box label="Según el sistema">
        <span class={text.number}>
          <StockLabel product={product} />
        </span>
      </Box>
      <PlaceBox product={product} />
      <Box label={`Vendidos en ${days} días`}>
        <span class={`${text.row} ${text.num} ${styles.row}`}>
          {`${formatDecimal(facts?.sold ?? 0)} ${unitLabel(product)}`}
        </span>
      </Box>
      <Box label="Último conteo">
        <span class={`${text.row} ${styles.row}`}>{facts?.countedAt ?? "Nunca"}</span>
      </Box>
    </div>
  );
};
