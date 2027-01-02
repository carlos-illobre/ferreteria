// CU-06 RF-VE-01 RF-VE-21
import type { JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { Columns, Help } from "@modules/ui-kit/client/ui/index";
import { FindRow } from "@domain/ProductFinder/FindRow";
import { VoiceField } from "@domain/Voice/VoiceField";
import type { Product } from "@shared/sell/types";
import { useCatalog } from "../useCatalog";
import { CatalogSide } from "./CatalogSide";
import { CatalogTable } from "./CatalogTable";
import { CatalogTools } from "./CatalogTools";

const SearchHelp = (): JSX.Element => (
  <Help title="Buscar un producto" width={340}>
    <p>
      Escribí parte del nombre, la marca o el código del proveedor. No hace falta escribirlo completo:{" "}
      <b>«cinta 3m azul»</b> encuentra la cinta. También podés decirlo: tocá el micrófono.
    </p>
    <p>
      También podés escanear el código de barras: tocá el botón de escanear, a la izquierda del buscador. Se
      abre la cámara de la computadora y, desde ahí, podés pasar a usar el celular.
    </p>
  </Help>
);

// Scan on the left of the search, as in Vender; the list filters while typing (RF-VE-01).
const SearchRow = (): JSX.Element => {
  const catalog = useCatalog();
  return (
    <FindRow
      help={<SearchHelp />}
      scanShortcut="catalog.scan"
      onScan={() => (catalog.isScanning.value = true)}
    >
      <VoiceField
        size="lg"
        value={catalog.query.value}
        placeholder="Buscá por nombre, marca o código"
        inputProps={{ controls: "catalog-table" }}
        data-shortcut="catalog.find"
        data-main-box
        onInput={(query) => (catalog.query.value = query)}
        finds={catalog.finds}
      />
    </FindRow>
  );
};

// The product of the side card: the one chosen, while the list has something.
const useSideProduct = (): Product | undefined => {
  const catalog = useCatalog();
  const product = catalog.products.value.find(({ id }) => id === catalog.openId.value);
  return catalog.shown.value.length ? product : undefined;
};

// With the first product chosen the card comes in and the names take more lines: its row, pushed down, stays in sight.
const useChosenInSight = (): void => {
  const openId = useCatalog().openId.value;
  const last = useRef(openId);
  useLayoutEffect(() => {
    if (last.current === null)
      document.querySelector("#catalog-table [data-open]")?.scrollIntoView({ block: "nearest" });
    last.current = openId;
  }, [openId]);
};

// The products on the left; on the right, the one chosen with its price explained, always in sight. With nothing to
// show there, the list takes the whole width.
export const CatalogDesktop = (): JSX.Element => {
  const product = useSideProduct();
  useChosenInSight();
  return (
    <Columns
      side={product ? <CatalogSide product={product} /> : null}
      sideWidth="380px"
      mainRows="auto auto minmax(0, 1fr)"
    >
      <SearchRow />
      <CatalogTools />
      <CatalogTable />
    </Columns>
  );
};
