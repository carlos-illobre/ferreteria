// CU-06 RF-PR-01 RF-PR-04
import type { JSX } from "preact";
import { Card } from "@modules/ui-kit/client/ui/index";
import { SideFoot, SideProduct, type SideProductProps } from "./SideProduct";

// The side card with the product chosen; a new one pops in when a row is chosen.
export const CatalogSide = ({ product }: SideProductProps): JSX.Element => (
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
