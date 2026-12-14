// CU-06 CU-07 CU-08 RF-VE-10 RF-IN-06 RF-IN-07 RF-IN-08 RF-IN-11 RF-IN-12 RF-PR-01 RF-PR-02 RF-PR-04 RF-PR-05 RF-PR-09 RF-LP-07 RF-LP-13 RF-LP-14 RF-LP-15 RF-CO-08 RF-US-07
import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { useRoute } from "preact-iso";
import { Empty, useScreenTitle, useViewport } from "@lib/ui/index";
import { getProductData } from "./api";
import { HeadActions } from "./components/HeadActions";
import { ProductDesktop } from "./components/ProductDesktop";
import { ProductLayers } from "./components/ProductLayers";
import { ProductPhone } from "./components/ProductPhone";
import { createProduct } from "./createProduct";
import { productActions } from "./productActions";
import { ProductContext, type ProductState } from "./ProductContext";

// undefined while it loads; null when there is no such product.
const useProductState = (): ProductState | null | undefined => {
  const id = useRoute().params["id"] ?? "";
  const [state, setState] = useState<ProductState | null | undefined>(undefined);
  // A layout effect: inside the View Transition that brings the screen, the product and its title are
  // in before the transition captures it, so a name can fly into the title.
  useLayoutEffect(() => {
    void getProductData(id).then((data) => {
      const store = data && createProduct(data);
      setState(store && { ...store, ...productActions(store) });
    });
  }, [id]);
  return state;
};

const Loaded = ({ product }: { product: ProductState }): JSX.Element => {
  useScreenTitle(product.file.value.shortName);
  return (
    <ProductContext.Provider value={product}>
      <HeadActions />
      {useViewport().isPhone.value ? <ProductPhone /> : <ProductDesktop />}
      <ProductLayers />
    </ProductContext.Provider>
  );
};

// A product's own screen: all that is known of it, its price explained, and add it to the sale.
export const ProductScreen = (): JSX.Element | null => {
  const product = useProductState();
  if (product === undefined) return null;
  if (product === null) return <Empty icon="package-search" title="No encontramos ese producto" />;
  return <Loaded product={product} />;
};
