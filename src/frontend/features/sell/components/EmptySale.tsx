import type { JSX } from "preact";
import { useLocation } from "preact-iso";
import { Button, Empty, Icon } from "@lib/ui/index";
import text from "./sellText.module.css";
import styles from "./EmptySale.module.css";

// Nothing in the sale yet: search or scan, or browse the products.
export const EmptySale = (): JSX.Element => {
  const { route } = useLocation();
  const browse = (): void => route("/catalog");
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
