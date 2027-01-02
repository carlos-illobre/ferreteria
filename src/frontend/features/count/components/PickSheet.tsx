// CU-11 CU-06 RF-IN-04 RF-VE-19
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, List, ListItem, Overlay, Stack, Thumb } from "@modules/ui-kit/client/ui/index";
import { matches } from "@domain/ProductFinder/searchProducts";
import { wordsOf } from "@domain/ProductFinder/typedWord";
import { VoiceField } from "@domain/Voice/VoiceField";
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
  const found = (typed: string): Product[] => {
    const words = wordsOf(typed);
    return count.products.value.filter((product) => matches(product, words));
  };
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
        <VoiceField
          isLarge
          value={query}
          placeholder="Escribí parte del nombre"
          hasFocus
          focusDelay={300}
          onInput={setQuery}
          finds={(said) => found(said).length > 0}
        />
        <Rows shown={found(query)} onPick={pick} />
      </Stack>
    </Overlay>
  );
};
