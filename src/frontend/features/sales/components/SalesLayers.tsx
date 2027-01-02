// CU-10 RF-VE-05 RF-VE-08 RF-VE-09 RF-VE-12 RF-VE-13
import type { JSX } from "preact";
import type { SalesLayer } from "../createSales";
import { useSales } from "../useSales";
import { ChangeDialog } from "./ChangeDialog";
import { CloseDialog } from "./CloseDialog";
import { OpenDialog } from "./OpenDialog";
import { OtherDay } from "./OtherDay";
import { PaperDialog } from "./PaperDialog";
import { ReasonDialog } from "./ReasonDialog";
import { SaleDialog } from "./SaleDialog";

const SaleLayer = ({ layer }: { layer: Extract<SalesLayer, { saleId: string }> }): JSX.Element | null => {
  const sale = useSales().day.value.sales.find(({ id }) => id === layer.saleId);
  if (!sale) return null;
  return layer.kind === "sale" ? (
    <SaleDialog sale={sale} />
  ) : (
    <ReasonDialog kind={layer.kind} sale={sale} picked={layer.picked} />
  );
};

const Layer = ({ layer }: { layer: SalesLayer }): JSX.Element => {
  if ("saleId" in layer) return <SaleLayer layer={layer} />;
  if (layer.kind === "open") return <OpenDialog />;
  if (layer.kind === "change") return <ChangeDialog />;
  return layer.kind === "close" ? <CloseDialog /> : <PaperDialog />;
};

// The windows the screen opens over the day: a sale, its void or return, opening and closing the cash
// register, the paper sales and the calendar of «Ver otro día».
export const SalesLayers = (): JSX.Element => {
  const { layer, dayAnchor } = useSales();
  return (
    <>
      {layer.value && <Layer key={layer.value.kind} layer={layer.value} />}
      {dayAnchor.value && <OtherDay anchor={dayAnchor.value} />}
    </>
  );
};
