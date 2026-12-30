// CU-06 RF-VE-01
import type { JSX } from "preact";
import { Columns, Help, SearchField } from "@modules/ui-kit/client/ui/index";
import { FindRow } from "@domain/ProductFinder/FindRow";
import { useCatalog } from "../useCatalog";
import { CatalogSide } from "./CatalogSide";
import { CatalogTable } from "./CatalogTable";
import { CatalogTools } from "./CatalogTools";

const SearchHelp = (): JSX.Element => (
  <Help title="Buscar un producto" width={340}>
    <p>
      Escribí parte del nombre, la marca o el código del proveedor. No hace falta escribirlo completo:{" "}
      <b>«cinta 3m azul»</b> encuentra la cinta.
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
      <SearchField
        size="lg"
        value={catalog.query.value}
        placeholder="Buscá por nombre, marca o código"
        inputProps={{ controls: "catalog-table" }}
        data-shortcut="catalog.find"
        data-main-box
        onInput={(query) => (catalog.query.value = query)}
      />
    </FindRow>
  );
};

// The products on the left; on the right, the one chosen with its price explained, always in sight.
export const CatalogDesktop = (): JSX.Element => (
  <Columns side={<CatalogSide />} sideWidth="380px" mainRows="auto auto minmax(0, 1fr)">
    <SearchRow />
    <CatalogTools />
    <CatalogTable />
  </Columns>
);
