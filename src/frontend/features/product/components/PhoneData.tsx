// CU-07 RF-IN-06 RF-PR-05 RF-PR-09 RF-LP-13
import type { ComponentChildren, JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Disclosure, Facts, Stack } from "@modules/ui-kit/client/ui/index";
import type { ProductFile } from "@shared/catalog/types";
import { useProductRecord } from "../useProductRecord";
import { BarcodeList } from "./BarcodeList";
import { listText } from "./listText";
import { vatFacts } from "./vatFacts";

type Fact = [string, ComponentChildren];

// Where it is, when it was counted and the prices to compare with.
const placeFacts = (file: ProductFile): Fact[] => {
  const { supplierSuggestedPrice: suggested, lastManualPrice: manual, supplier } = file.product;
  return [
    ["Ubicación", file.location ?? "Sin ubicación"],
    ["Contado", file.countedAt ?? "Nunca"],
    ...(suggested === null ? [] : [[`Sugerido ${supplier}`, formatMoney(suggested)] as Fact]),
    ...(manual
      ? [["Último a mano", `${formatMoney(manual.price)} · ${manual.date} · ${manual.by}`] as Fact]
      : []),
  ];
};

// What the supplier's list says of it.
const listFacts = (file: ProductFile): Fact[] => {
  const { product } = file;
  return [
    ["Código", <span class={text.num}>{product.code}</span>],
    ["Lista", listText(file, false)],
    ...(product.quantityNote ? [["Por cantidad", `«${product.quantityNote}»`] as Fact] : []),
    ...vatFacts(product),
  ];
};

export const PhoneData = (): JSX.Element => {
  const file = useProductRecord().file.value;
  const place = file.location?.split(" · ")[0] ?? "Sin ubicación";
  return (
    <Disclosure summary="Datos" value={`${place} · ${countText(file.barcodes.length, "código")}`}>
      <Stack>
        <Facts rows={[...placeFacts(file), ...listFacts(file)]} />
        <BarcodeList />
      </Stack>
    </Disclosure>
  );
};
