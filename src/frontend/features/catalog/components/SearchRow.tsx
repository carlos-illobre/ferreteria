// CU-06 RF-VE-01
import type { JSX } from "preact";
import { Help, SearchField } from "@lib/ui/index";
import { ScanButton } from "@domain/BarcodeScanner/ScanButton";
import { refilter } from "../createCatalog";
import { useCatalog } from "../useCatalog";
import styles from "./CatalogDesktop.module.css";

// Scan on the left of the search, as in Vender; the list filters while typing (RF-VE-01).
export const SearchRow = (): JSX.Element => {
  const catalog = useCatalog();
  return (
    <div class={styles.row}>
      <ScanButton onScan={() => (catalog.isScanning.value = true)} />
      <SearchField
        isLarge
        class={styles.grow}
        value={catalog.query.value}
        placeholder="Buscá por nombre, marca o código"
        onInput={(query) => refilter(() => (catalog.query.value = query))}
      />
      <Help title="Buscar un producto" width={340}>
        <p>
          Escribí parte del nombre, la marca o el código del proveedor. No hace falta escribirlo completo:{" "}
          <b>«cinta 3m azul»</b> encuentra la cinta.
        </p>
        <p>
          También podés escanear el código de barras: tocá el botón de escanear, a la izquierda del buscador.
          Se abre la cámara de la computadora y, desde ahí, podés pasar a usar el celular.
        </p>
      </Help>
    </div>
  );
};
