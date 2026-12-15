// CU-11 CU-06 RF-IN-04
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Button, List, ListItem, Overlay, SearchField, Thumb } from "@lib/ui/index";
import { foldText } from "@domain/ProductFinder/foldText";
import type { Product } from "@shared/sell/types";
import { useCount } from "../useCount";
import text from "./countText.module.css";
import styles from "./PickSheet.module.css";

const matches = (products: Product[], query: string): Product[] => {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  return products.filter((each) =>
    words.every((word) => foldText(`${each.name} ${each.brand}`).includes(word)),
  );
};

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
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => box.current?.querySelector("input")?.focus(), 300);
    return () => clearTimeout(timer);
  }, []);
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
      <div ref={box} class={styles.stack}>
        <SearchField isLarge value={query} placeholder="Escribí parte del nombre" onInput={setQuery} />
        <Rows shown={matches(count.products.value, query)} onPick={pick} />
      </div>
    </Overlay>
  );
};
