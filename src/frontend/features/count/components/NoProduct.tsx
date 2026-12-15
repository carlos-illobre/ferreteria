// CU-11 RF-IN-04
import type { JSX } from "preact";
import { Button, Empty, Icon, useViewport } from "@lib/ui/index";
import { useCount } from "../useCount";
import text from "./countText.module.css";
import styles from "./Found.module.css";

// Nothing scanned yet: the card invites to scan, or, on the phone, to search by name.
export const NoProduct = (): JSX.Element => {
  const count = useCount();
  return (
    <div class={styles.none}>
      <Empty icon="scan-barcode" title="Escaneá un producto">
        <div class={text.quiet}>O escribí parte del nombre</div>
        {useViewport().isPhone.value && (
          <Button variant="soft" class={styles.searchByName} onClick={() => (count.isPicking.value = true)}>
            <Icon name="search" size="s" />
            Buscar por nombre
          </Button>
        )}
      </Empty>
    </div>
  );
};
