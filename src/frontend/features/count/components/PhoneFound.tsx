// CU-11 RF-IN-04 RF-IN-06 RF-IN-07 RF-IN-10 RF-IN-13
import type { JSX } from "preact";
import { formatDecimal } from "@lib/format/formatDecimal";
import { Button, Disclosure, Icon } from "@lib/ui/index";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { Product } from "@shared/sell/types";
import { useCount } from "../useCount";
import { CountNotice } from "./CountNotice";
import { FoundHead } from "./FoundHead";
import { minText } from "./minText";
import { NoProduct } from "./NoProduct";
import { Suggested } from "./Suggested";
import card from "./countCard.module.css";
import found from "./Found.module.css";
import text from "./countText.module.css";
import styles from "./CountPhone.module.css";

// Where it is and its minimum in one line, with «Cambiar».
const Place = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  const place = count.places.value[product.id];
  return (
    <>
      <span class={text.quieter}>
        <Icon name="map-pin" size="s" />
        {` ${place?.location ?? "Sin ubicación"} · ${minText(product, place)}`}
      </span>
      <Button variant="plain" size="sm" onClick={() => (count.isPlacing.value = true)}>
        <Icon name="pencil" size="s" />
        Cambiar
      </Button>
    </>
  );
};

// How much it sold and when it was last counted, as the computer's boxes.
const Facts = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  const facts = count.data.facts[product.id];
  const sold = `${formatDecimal(facts?.sold ?? 0)} ${unitLabel(product)}`;
  return (
    <div class={text.quieter}>
      {`Vendidos en ${count.data.progress.days} días: ${sold} · Último conteo: ${facts?.countedAt ?? "nunca"}`}
    </div>
  );
};

// The same as the computer's card, in lines: what the system says and how much it sold, under the name.
const Found = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  const search = (
    <Button
      variant="plain"
      isIcon
      label="Buscar otro producto"
      class={styles.search}
      onClick={() => (count.isPicking.value = true)}
    >
      <Icon name="search" />
    </Button>
  );
  return (
    <div class={card.body}>
      <FoundHead product={product} end={search} />
      <CountNotice />
      {product.isCounted && (
        <span
          class={text.quieter}
        >{`Según el sistema: ${formatDecimal(product.stock ?? 0)} ${unitLabel(product)}`}</span>
      )}
      <Place product={product} />
      <Facts product={product} />
    </div>
  );
};

// The product being counted; what to count next, folded under it.
export const PhoneFound = (): JSX.Element => {
  const product = useCount().product.value;
  return (
    <div class={`${card.card} ${found.found}`}>
      {product ? <Found key={product.id} product={product} /> : <NoProduct key="none" />}
      {product && (
        <Disclosure summary="Sugeridos para contar">
          <div class={styles.stack}>
            <Suggested />
          </div>
        </Disclosure>
      )}
    </div>
  );
};
