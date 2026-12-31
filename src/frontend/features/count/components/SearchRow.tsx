// CU-11 CU-06 RF-IN-04 RF-VE-01
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { Help, Pill } from "@modules/ui-kit/client/ui/index";
import { FindRow } from "@domain/ProductFinder/FindRow";
import { ProductFinder } from "@domain/ProductFinder/ProductFinder";
import type { Product } from "@shared/sell/types";
import { useCount } from "../useCount";

const ScanHelp = (): JSX.Element => (
  <Help title="Cómo se cuenta" width={340}>
    <p>Así se cuenta, de a un producto:</p>
    <ol>
      <li>
        Tocá el botón de escanear, a la izquierda del buscador, y apuntá al código (con la cámara de la
        computadora o con el celular), o escribí parte del nombre.
      </li>
      <li>Contá lo que hay en el estante y escribí la cantidad.</li>
      <li>
        Tocá <b>Guardar</b>: el producto queda a la vista, para revisarlo o corregir la cantidad. Para seguir,
        escaneá o buscá el próximo.
      </li>
    </ol>
    <p>Se cuenta de a poco, cuando haya un rato.</p>
  </Help>
);

// Each suggestion says whether it was never counted.
const uncounted = (product: Product): JSX.Element | null =>
  product.isCounted ? null : <Pill>Sin contar</Pill>;

// Scan or search the product to count, with the finder ready to type (CU-11 «Contar»). ProductFinder
// takes no focus of its own: the row puts the cursor in it, and again once a count is saved: what a barcode reader
// types, or the person, is the next product, never another quantity.
export const SearchRow = (): JSX.Element => {
  const count = useCount();
  const row = useRef<HTMLDivElement>(null);
  const saved = count.saved.value;
  const toBox = (): void => {
    const box = row.current?.querySelector("input");
    box?.focus();
    box?.select();
  };
  useEffect(toBox, []);
  useEffect(() => {
    if (saved) toBox();
  }, [saved]);
  return (
    <div ref={row}>
      <FindRow help={<ScanHelp />} scanShortcut="count.scan" onScan={() => (count.isScanning.value = true)}>
        <ProductFinder
          products={count.products.value}
          placeholder="Buscá un producto para contarlo"
          isLarge
          meta={uncounted}
          shortcut="count.find"
          isMain
          onPick={(product) => count.open(product)}
        />
      </FindRow>
    </div>
  );
};
