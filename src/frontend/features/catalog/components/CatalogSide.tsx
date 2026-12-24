// CU-06 RF-PR-01 RF-PR-04
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, Empty } from "@modules/ui-kit/client/ui/index";
import { useCatalog } from "../useCatalog";
import { SideFoot, SideProduct } from "./SideProduct";
import styles from "./CatalogSide.module.css";

// The side card: the product chosen, or what to do while there is none (docs/ux/lineamientos.md). A new
// product pops in when a row is chosen.
export const CatalogSide = (): JSX.Element => {
  const catalog = useCatalog();
  const product = catalog.products.value.find(({ id }) => id === catalog.openId.value);
  if (!catalog.shown.value.length || !product)
    return (
      <Card tag="aside" isScroll isPop>
        <Empty icon="package-search" class={styles.empty}>
          <div class={text.quiet}>Elegí un producto para ver su precio</div>
        </Empty>
      </Card>
    );
  return (
    <Card
      key={product.id}
      tag="aside"
      isScroll
      isPop
      isFootStacked
      isFootLoose
      foot={<SideFoot product={product} />}
    >
      <SideProduct product={product} />
    </Card>
  );
};
