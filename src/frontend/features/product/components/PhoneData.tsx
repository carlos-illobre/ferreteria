// CU-07 RF-IN-06 RF-PR-05 RF-PR-09 RF-LP-13
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Disclosure } from "@lib/ui/index";
import type { ProductFile } from "@shared/catalog/types";
import { useProduct } from "../useProduct";
import { BarcodeList } from "./BarcodeList";
import { listText } from "./listText";
import { VatFacts } from "./VatFacts";
import data from "./ListDataCard.module.css";
import styles from "./ProductPhone.module.css";

// Where it is, when it was counted and the prices to compare with.
const PlaceFacts = ({ file }: { file: ProductFile }): JSX.Element => {
  const { supplierSuggestedPrice: suggested, lastManualPrice: manual, supplier } = file.product;
  return (
    <>
      <dt>Ubicación</dt>
      <dd>{file.location ?? "Sin ubicación"}</dd>
      <dt>Contado</dt>
      <dd>{file.countedAt ?? "Nunca"}</dd>
      {suggested !== null && (
        <>
          <dt>{`Sugerido ${supplier}`}</dt>
          <dd>{formatMoney(suggested)}</dd>
        </>
      )}
      {manual && (
        <>
          <dt>Último a mano</dt>
          <dd>{`${formatMoney(manual.price)} · ${manual.date} · ${manual.by}`}</dd>
        </>
      )}
    </>
  );
};

// What the supplier's list says of it.
const ListFacts = ({ file }: { file: ProductFile }): JSX.Element => {
  const { product } = file;
  return (
    <>
      <dt>Código</dt>
      <dd class={data.num}>{product.code}</dd>
      <dt>Lista</dt>
      <dd>{listText(file, false)}</dd>
      {product.quantityNote && (
        <>
          <dt>Por cantidad</dt>
          <dd>{`«${product.quantityNote}»`}</dd>
        </>
      )}
      <VatFacts product={product} />
    </>
  );
};

export const PhoneData = (): JSX.Element => {
  const file = useProduct().file.value;
  const codes = file.barcodes.length;
  const summary = `${file.location?.split(" · ")[0] ?? "Sin ubicación"} · ${codes} ${codes === 1 ? "código" : "códigos"}`;
  return (
    <Disclosure
      summary={
        <>
          Datos<span class={styles.sumVal}>{summary}</span>
        </>
      }
    >
      <div class={styles.data}>
        <dl class={data.facts}>
          <PlaceFacts file={file} />
          <ListFacts file={file} />
        </dl>
        <BarcodeList />
      </div>
    </Disclosure>
  );
};
