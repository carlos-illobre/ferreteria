// CU-07 RF-LP-13 RF-IN-11
import type { JSX } from "preact";
import { Help, Pill, Thumb } from "@lib/ui/index";
import { photoLabels } from "@domain/ProductPhoto/photoLabels";
import { photoMorph } from "@domain/ProductPhoto/photoMorph";
import { useProduct } from "../useProduct";
import { BarcodeList } from "./BarcodeList";
import { listText } from "./listText";
import { VatFacts } from "./VatFacts";
import { ProductCard } from "./ProductCard";
import styles from "./card.module.css";
import data from "./ListDataCard.module.css";

const Facts = (): JSX.Element => {
  const { file } = useProduct();
  const { product } = file.value;
  return (
    <dl class={data.facts}>
      <dt>Proveedor</dt>
      <dd>
        <Pill tone="outline">{product.supplier}</Pill>
      </dd>
      <dt>Código</dt>
      <dd class={data.num}>{product.code}</dd>
      <dt>Lista</dt>
      <dd>{listText(file.value, true)}</dd>
      {product.quantityNote && (
        <>
          <dt>Por cantidad</dt>
          <dd>
            {`«${product.quantityNote}» `}
            <span class={data.quieter}>(así dice la lista)</span>
          </dd>
        </>
      )}
      <VatFacts product={product} />
    </dl>
  );
};

// All the supplier's list says to identify the product, and the barcodes it is scanned by.
export const ListDataCard = (): JSX.Element => {
  const state = useProduct();
  const { product } = state.file.value;
  const help = (
    <Help title="Datos de la lista">
      Todo lo que trae la lista del proveedor para identificar el producto. Se actualiza solo cuando llega una
      lista nueva.
    </Help>
  );
  return (
    <ProductCard title="Datos de la lista" head={help} class={data.card} delay={200}>
      <div class={styles.body}>
        <div class={styles.row}>
          <Thumb
            src={product.photoUrl}
            size="lg"
            {...photoLabels(product)}
            onClick={(thumb) => photoMorph.open(thumb, () => (state.isTakingPhoto.value = true))}
          />
          <div>
            <div class={data.name}>{product.name}</div>
            <div class={data.quiet}>{`${product.brand} · ${product.presentation}`}</div>
          </div>
        </div>
        <Facts />
        <BarcodeList />
      </div>
    </ProductCard>
  );
};
