// CU-11 RF-IN-04
import type { JSX } from "preact";
import { Button, Empty, useViewport } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { useCount } from "../useCount";
import styles from "./Found.module.css";

// Nothing scanned yet: the card invites to scan (its badge opens the camera), or, on the phone, to search by name.
export const NoProduct = (): JSX.Element => {
  const count = useCount();
  return (
    <Empty
      icon="scan-barcode"
      title="Escaneá un producto"
      badgeMotion="pulse"
      action={{ label: "Escanear un producto", onClick: () => (count.isScanning.value = true) }}
      class={styles.none}
    >
      <div class={text.quiet}>O escribí parte del nombre</div>
      {useViewport().isPhone.value && (
        <Button
          variant="soft"
          icon="search"
          class={styles.searchByName}
          onClick={() => (count.isPicking.value = true)}
        >
          Buscar por nombre
        </Button>
      )}
    </Empty>
  );
};
