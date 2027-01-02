// RF-LP-23 RF-LP-24: «En la planilla de ERPA», in a product's detail: folded until it is asked for, or open if its price is in doubt. It carries the cost: only
// with the eye open. What is inside comes apart from the first load (ADR-0006).
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useApart } from "@lib/apart/useApart";
import { Disclosure } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";

export interface SupplierRowProps {
  product: Product;
  // Folded at the edge of a card (false: on its own, as on the phone's page).
  isInCard?: boolean;
  // The screen's own copy of the product, when it has one.
  onDoubt?: (isDoubted: boolean) => void;
}

const load = () => import("./SupplierRowBody").then((m) => m.SupplierRowBody);

const Opened = ({ product, isInCard = true, onDoubt }: SupplierRowProps): JSX.Element => {
  const [isOpen, setIsOpen] = useState(Boolean(product.isPriceDoubted));
  const [place, setPlace] = useState<string | null>(null);
  const Body = useApart(load, isOpen);
  return (
    <Disclosure
      summary={`En la planilla de ${product.supplier}`}
      value={place ?? "Comprobar el precio"}
      isInCard={isInCard}
      isOpen={isOpen}
      onToggle={setIsOpen}
    >
      {isOpen && Body && <Body productId={product.id} onPlace={setPlace} onDoubt={onDoubt} />}
    </Disclosure>
  );
};

// Another product, another row.
export const SupplierRow = (props: SupplierRowProps): JSX.Element | null =>
  props.product.supplier ? <Opened key={props.product.id} {...props} /> : null;
