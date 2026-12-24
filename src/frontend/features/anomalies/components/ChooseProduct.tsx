// CU-03 RF-AN-02 RF-CO-08
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { useDeviceCatalog } from "@domain/DeviceCatalog/useDeviceCatalog";
import { ProductFinder } from "@domain/ProductFinder/ProductFinder";
import { Notice, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import styles from "./AnomalySide.module.css";

export interface ChooseProductProps {
  onPick: (product: Product) => void;
  onClose: () => void;
}

// «Elegir otro»: the same product finder as Vender and Pedidos, over the device's catalog without the provisional
// products; the one picked takes the provisional's stock.
export const ChooseProduct = ({ onPick, onClose }: ChooseProductProps): JSX.Element => {
  const { products, prep } = useDeviceCatalog();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.querySelector("input")?.focus(), []);
  return (
    <Overlay
      title="Elegir el producto"
      icon="package-search"
      isIconDesktopOnly
      foot={<OverlayFoot back={{ onClick: onClose }} />}
      onClose={onClose}
    >
      <div ref={box} class={styles.choose}>
        <Notice tone="info" icon="package" isInline>
          Buscá el producto de la lista que corresponde: se le pasa el stock del provisorio.
        </Notice>
        <ProductFinder
          products={products.filter((product) => product.status !== "provisional")}
          prep={prep}
          placeholder="Buscá el producto"
          isInline
          onPick={onPick}
        />
      </div>
    </Overlay>
  );
};
