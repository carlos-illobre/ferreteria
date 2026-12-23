// CU-11 CU-06 RF-IN-04
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { hasWords } from "@modules/es-ar/shared/hasWords";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, List, ListItem, Overlay, SearchField, Stack, Thumb } from "@modules/ui-kit/client/ui/index";
import { productSearchText } from "@shared/catalog/productSearchText";
import type { Product } from "@shared/sell/types";
import { useCount } from "../useCount";
import styles from "./PickSheet.module.css";

const Rows = ({ shown, onPick }: { shown: Product[]; onPick: (product: Product) => void }): JSX.Element => {
  if (!shown.length) return <div class={`${text.quiet} ${styles.none}`}>No hay productos con ese nombre</div>;
  return (
    <List class={styles.list}>
      {shown.map((product) => (
        <ListItem
          key={product.id}
          lead={<Thumb src={product.photoUrl} size="sm" />}
          onClick={() => onPick(product)}
        >
          <span class={`${text.row} ${styles.name}`}>{product.name}</span>
          <span class={text.quieter}>{`${product.brand}${product.isCounted ? "" : " · Sin contar"}`}</span>
        </ListItem>
      ))}
    </List>
  );
};

// The phone's «Buscar el producto» (CU-11: «busca o escanea»): all the products, filtered while typing.
export const PickSheet = (): JSX.Element => {
  const count = useCount();
  const [query, setQuery] = useState("");
  const close = (): void => void (count.isPicking.value = false);
  const pick = (product: Product): void => {
    close();
    count.open(product);
  };
  const foot = (
    <Button variant="plain" isBlock onClick={close}>
      Cancelar
    </Button>
  );
  return (
    <Overlay title="Buscar el producto" icon="search" foot={foot} onClose={close}>
      <Stack>
        {/* The sheet slides in first. */}
        <SearchField
          isLarge
          value={query}
          placeholder="Escribí parte del nombre"
          hasFocus
          focusDelay={300}
          onInput={setQuery}
        />
        <Rows
          shown={count.products.value.filter((product) => hasWords(productSearchText(product), query))}
          onPick={pick}
        />
      </Stack>
    </Overlay>
  );
};
