// CU-11 RF-IN-05 RF-AN-03
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { Notice } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { isCountDifferent } from "@shared/count/isCountDifferent";
import type { Product } from "@shared/sell/types";
import { savedText } from "../savedText";
import { useCount } from "../useCount";

// Once saved, it says so while the product is on screen, and how to correct it.
const Saved = ({ product }: { product: Product }): JSX.Element | null => {
  const saved = useCount().saved.value;
  if (!saved) return null;
  return (
    <Notice tone="success" icon="circle-check">
      <b>{savedText(product, saved.quantity)}</b>
      {saved.isDifferent && " · La diferencia quedó en Anomalías"}
      <div class={text.quieter}>Si te equivocaste, escribí otra cantidad y guardá de nuevo.</div>
    </Notice>
  );
};

// What is typed differs from what the system had; null: no difference, or nothing new typed.
const useDifference = (): string | null => {
  const { compared, quantity, typed, isPadSaved, data } = useCount();
  const product = compared.value;
  if (!product || isPadSaved.value) return null;
  if (!isCountDifferent(product, quantity.value, data.countDiff)) return null;
  return `Había ${formatDecimal(product.stock ?? 0)} según el sistema y contaste ${typed.value}.`;
};

// Before saving: a first count turns the product into counted; a different count of a counted one
// leaves the difference in Anomalías (RF-IN-05).
export const CountNotice = (): JSX.Element | null => {
  const count = useCount();
  const product = count.product.value;
  const difference = useDifference();
  if (!product) return null;
  if (difference)
    return (
      <Notice tone="urgent" icon="triangle-alert">
        {`${difference} Al guardar queda la diferencia en `}
        <b>Anomalías</b>.
      </Notice>
    );
  if (product.isCounted) return <Saved product={product} />;
  return (
    <Notice tone="info" icon="info" isInline>
      Primer conteo: al guardar pasa a inventariado.
    </Notice>
  );
};
