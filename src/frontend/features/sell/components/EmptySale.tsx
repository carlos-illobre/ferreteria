// CU-09
// Nothing in the sale yet: search or scan, or browse the products.
import type { JSX } from "preact";
import { useLocation } from "preact-iso";
import { Button, Empty } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./EmptySale.module.css";

export const EmptySale = (): JSX.Element => {
  const { route } = useLocation();
  const browse = (): void => route("/catalog");
  return (
    <div class={styles.wrap}>
      <Empty icon="shopping-cart" title="La venta está vacía">
        <div class={text.quiet}>Buscá un producto arriba o escanealo.</div>
        <Button variant="soft" size="sm" icon="search" onClick={browse}>
          Ver los productos
        </Button>
      </Empty>
    </div>
  );
};
