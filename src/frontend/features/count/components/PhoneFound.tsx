// CU-11 RF-IN-04 RF-IN-06 RF-IN-07 RF-IN-10 RF-IN-13 RF-US-22
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { Button, Card, CardBody, Disclosure, Icon, Stack, useFlash } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { canDo } from "@domain/Access/canDo";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { Product } from "@shared/sell/types";
import type { StockPlace } from "@shared/catalog/types";
import { useCount } from "../useCount";
import { CountNotice } from "./CountNotice";
import { FoundHead } from "./FoundHead";
import { minText } from "./minText";
import { NoProduct } from "./NoProduct";
import { Suggested } from "./Suggested";
import card from "./countCard.module.css";
import found from "./Found.module.css";
import styles from "./CountPhone.module.css";

const isPlaced = (place: StockPlace | undefined): boolean =>
  Boolean(place && (place.location || place.minStock !== null));

const PlaceButton = ({ isEmpty }: { isEmpty: boolean }): JSX.Element => {
  const count = useCount();
  return (
    <Button
      variant="plain"
      size="sm"
      icon={isEmpty ? "plus" : "pencil"}
      onClick={() => (count.isPlacing.value = true)}
    >
      {isEmpty ? "Agregar" : "Actualizar"}
    </Button>
  );
};

// Where it is and its minimum in one line, and the button to add or update them («Cambiar productos»).
const Place = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  const place = count.places.value[product.id];
  return (
    <>
      <span class={text.quieter}>
        <Icon name="map-pin" size="s" />
        {` ${place?.location ?? "Sin ubicación"} · ${minText(product, place)}`}
      </span>
      {canDo("products.edit") && <PlaceButton isEmpty={!isPlaced(place)} />}
    </>
  );
};

// How much it sold and when it was last counted, as the computer's boxes.
const Facts = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  const facts = count.facts.value[product.id];
  const sold = `${formatDecimal(facts?.sold ?? 0)} ${unitLabel(product)}`;
  return (
    <div class={text.quieter}>
      {`Vendidos en ${count.data.progress.days} días: ${sold} · Último conteo: ${facts?.countedAt ?? "nunca"}`}
    </div>
  );
};

// What the system says; a count saved flashes it.
const Stock = ({ product }: { product: Product }): JSX.Element => {
  const flash = useFlash<HTMLSpanElement>(product.stock);
  return (
    <div class={text.quieter}>
      {"Según el sistema: "}
      <span ref={flash}>{`${formatDecimal(product.stock ?? 0)} ${unitLabel(product)}`}</span>
    </div>
  );
};

// The same as the computer's card, in lines: what the system says and how much it sold, under the name.
const Found = ({ product }: { product: Product }): JSX.Element => {
  const count = useCount();
  const search = (
    <Button
      variant="plain"
      icon="search"
      iconSize="m"
      isIcon
      label="Buscar otro producto"
      class={styles.search}
      onClick={() => (count.isPicking.value = true)}
    />
  );
  return (
    <CardBody isScroll class={card.body}>
      <FoundHead product={product} end={search} />
      <CountNotice />
      {product.isCounted && <Stock product={product} />}
      <Place product={product} />
      <Facts product={product} />
    </CardBody>
  );
};

// The product being counted; what to count next, folded under it.
export const PhoneFound = (): JSX.Element => {
  const product = useCount().product.value;
  return (
    <Card isFill isPop class={found.found}>
      {product ? <Found key={product.id} product={product} /> : <NoProduct key="none" />}
      {product && (
        <Disclosure summary="Sugeridos para contar">
          <Stack>
            <Suggested />
          </Stack>
        </Disclosure>
      )}
    </Card>
  );
};
