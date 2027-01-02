// RF-LP-24: «Precio en duda»: somebody said it is wrong; in the finders, the sale and the product's own data. It is sold all the same.
import type { JSX } from "preact";
import { Pill } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";

export const DoubtPill = ({ product }: { product: Pick<Product, "isPriceDoubted"> }): JSX.Element | null =>
  product.isPriceDoubted ? (
    <>
      {" "}
      <Pill tone="urgent">Precio en duda</Pill>
    </>
  ) : null;
