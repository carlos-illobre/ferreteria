import type { JSX } from "preact";
import { useLocation } from "preact-iso";
import { Button, Empty, Icon, useViewport } from "@lib/ui/index";
import text from "./sellText.module.css";
import styles from "./EmptySale.module.css";

// Nothing in the sale yet: search or scan, or browse the products.
export const EmptySale = (): JSX.Element => {
  const { route } = useLocation();
  const isPhone = useViewport().isPhone.value;
  const browse = (): void => route("/catalog");
  if (isPhone) {
    return (
      <Empty icon="shopping-cart" title="Vacía">
        <Button variant="soft" size="sm" onClick={browse}>
          Buscar
        </Button>
      </Empty>
    );
  }
  return (
    <div class={styles.wrap}>
      <Empty icon="shopping-cart" title="La venta está vacía">
        <div class={text.quiet}>Buscá un producto arriba o escanealo.</div>
        <Button variant="soft" size="sm" onClick={browse}>
          <Icon name="search" size="s" />
          Ver los productos
        </Button>
      </Empty>
    </div>
  );
};
