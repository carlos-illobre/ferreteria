// CU-11 RF-IN-05 RF-AN-03
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { isCountDifferent } from "@shared/count/isCountDifferent";
import { useCount } from "../useCount";

// Before saving: a first count turns the product into counted; a different count of a counted one
// leaves the difference in Anomalías (RF-IN-05).
export const CountNotice = (): JSX.Element | null => {
  const count = useCount();
  const product = count.product.value;
  const quantity = count.quantity.value;
  if (!product) return null;
  if (isCountDifferent(product, quantity, count.data.countDiff))
    return (
      <Notice tone="urgent" icon="triangle-alert">
        {`Había ${formatDecimal(product.stock ?? 0)} según el sistema y contaste ${count.typed.value}. Al guardar queda la diferencia en `}
        <b>Anomalías</b>.
      </Notice>
    );
  if (product.isCounted) return null;
  return (
    <Notice tone="info" icon="info" isInline>
      Primer conteo: al guardar pasa a inventariado.
    </Notice>
  );
};
