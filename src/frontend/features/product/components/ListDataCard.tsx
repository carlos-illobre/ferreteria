// CU-07 RF-LP-13 RF-IN-11
import type { ComponentChildren, JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, CardBody, Facts, Help, Pill, Thumb } from "@modules/ui-kit/client/ui/index";
import { photoTap } from "@domain/ProductPhoto/photoTap";
import type { ProductFile } from "@shared/catalog/types";
import { useProductRecord } from "../useProductRecord";
import { BarcodeList } from "./BarcodeList";
import { listText } from "./listText";
import { vatFacts } from "./vatFacts";
import styles from "./card.module.css";

const factsOf = (file: ProductFile): [string, ComponentChildren][] => {
  const { product } = file;
  const quantity: [string, ComponentChildren][] = product.quantityNote
    ? [
        [
          "Por cantidad",
          <>
            {`«${product.quantityNote}» `}
            <span class={text.quieter}>(así dice la lista)</span>
          </>,
        ],
      ]
    : [];
  return [
    ["Proveedor", <Pill tone="outline">{product.supplier}</Pill>],
    ["Código", <span class={text.num}>{product.code}</span>],
    ["Lista", listText(file, true)],
    ...quantity,
    ...vatFacts(product),
  ];
};

// All the supplier's list says to identify the product, and the barcodes it is scanned by.
export const ListDataCard = (): JSX.Element => {
  const record = useProductRecord();
  const { product } = record.file.value;
  const help = (
    <Help title="Datos de la lista">
      Todo lo que trae la lista del proveedor para identificar el producto. Se actualiza solo cuando llega una
      lista nueva.
    </Help>
  );
  return (
    <Card title="Datos de la lista" help={help} isHeadTight isFill isPop delay={200}>
      <CardBody isScroll>
        <div class={styles.row}>
          <Thumb
            src={product.photoUrl}
            size="lg"
            {...photoTap(product, () => (record.isTakingPhoto.value = true))}
          />
          <div>
            <div class={text.row}>{product.name}</div>
            <div class={text.quiet}>{`${product.brand} · ${product.presentation}`}</div>
          </div>
        </div>
        <Facts rows={factsOf(record.file.value)} />
        <BarcodeList />
      </CardBody>
    </Card>
  );
};
