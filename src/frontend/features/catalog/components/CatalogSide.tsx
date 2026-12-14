// CU-06 RF-PR-01 RF-PR-04
import type { JSX } from "preact";
import { useEntersByTransition } from "@lib/motion/useEntersByTransition";
import { Empty } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import { useCatalog } from "../useCatalog";
import { SideProduct } from "./SideProduct";
import text from "./catalogText.module.css";
import styles from "./CatalogSide.module.css";

// A new product pops in, as the mockup's card does when a row is chosen; brought by the row's
// transition (the name flies into it), it is already in place.
const SideCard = ({ product }: { product: Product }): JSX.Element => {
  const isByTransition = useEntersByTransition("side");
  return (
    <aside class={`${styles.side} ${isByTransition ? "" : styles.pop}`}>
      <SideProduct product={product} />
    </aside>
  );
};

// The side card: the product chosen, or what to do while there is none (docs/ux/lineamientos.md).
export const CatalogSide = (): JSX.Element => {
  const catalog = useCatalog();
  const product = catalog.products.value.find(({ id }) => id === catalog.openId.value);
  if (!catalog.shown.value.length || !product)
    return (
      <aside class={`${styles.side} ${styles.pop}`}>
        <div class={styles.empty}>
          <Empty icon="package-search">
            <div class={text.quiet}>Elegí un producto para ver su precio</div>
          </Empty>
        </div>
      </aside>
    );
  return <SideCard key={product.id} product={product} />;
};
