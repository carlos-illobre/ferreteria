// CU-11 RF-IN-06 RF-IN-07 RF-IN-10 RF-US-22
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Icon, MiniStat, useFlash } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { Product } from "@shared/sell/types";
import { useCount } from "../useCount";
import { minText } from "./minText";
import look from "./countLook.module.css";
import styles from "./Found.module.css";

// Where it is and its minimum, without «Cambiar productos»: only to read.
const PlaceFacts = ({ product }: { product: Product }): JSX.Element => {
  const place = useCount().places.value[product.id];
  return (
    <MiniStat label="Ubicación" note={minText(product, place)} class={styles.loc}>
      <span class={`${text.row} ${styles.row}`}>{place?.location || "Sin ubicación"}</span>
    </MiniStat>
  );
};

// Where it is and its minimum: tapping the box changes them, with «Cambiar productos».
const PlaceBox = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  const place = count.places.value[product.id];
  const location = place?.location;
  return (
    <MiniStat
      label="Ubicación"
      help={<Icon name={location ? "pencil" : "plus"} size="s" />}
      note={minText(product, place)}
      ariaLabel="Actualizar la ubicación y el mínimo"
      class={styles.loc}
      data-shortcut="count.place"
      onClick={() => (count.isPlacing.value = true)}
    >
      <span class={`${text.row} ${styles.row} ${location ? "" : styles.add}`}>{location || "Agregar"}</span>
    </MiniStat>
  );
};

const Place = ({ product }: { product: Product }): JSX.Element =>
  canDo("products.edit") ? <PlaceBox product={product} /> : <PlaceFacts product={product} />;

// What the system says, where it is, how much it sold and when it was last counted.
export const FoundFacts = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  const facts = count.facts.value[product.id];
  const days = count.data.progress.days;
  // A count saved flashes the new stock.
  const flash = useFlash<HTMLSpanElement>(product.stock);
  return (
    <div class={styles.was}>
      <MiniStat label="Según el sistema">
        <span ref={flash} class={look.number}>
          <StockLabel product={product} />
        </span>
      </MiniStat>
      <Place product={product} />
      <MiniStat label={`Vendidos en ${days} días`}>
        <span class={`${text.row} ${text.num} ${styles.row}`}>
          {`${formatDecimal(facts?.sold ?? 0)} ${unitLabel(product)}`}
        </span>
      </MiniStat>
      <MiniStat label="Último conteo">
        <span class={`${text.row} ${styles.row}`}>{facts?.countedAt ?? "Nunca"}</span>
      </MiniStat>
    </div>
  );
};
