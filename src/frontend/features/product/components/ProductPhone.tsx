// CU-07 CU-08 RF-PR-01 RF-IN-07 RF-US-07
import type { JSX } from "preact";
import { useNavigate } from "@lib/motion/useNavigate";
import { ActionBar, Button, Thumb } from "@lib/ui/index";
import { MarkupPicker } from "@domain/MarkupPicker/MarkupPicker";
import { ProductPricing } from "@domain/ProductDetail/ProductPricing";
import { photoLabels } from "@domain/ProductPhoto/photoLabels";
import { photoMorph } from "@domain/ProductPhoto/photoMorph";
import { AddToSaleButton } from "@domain/SaleAdd/AddToSaleButton";
import { useProduct } from "../useProduct";
import { PhoneData } from "./PhoneData";
import { PhoneHistory } from "./PhoneHistory";
import { PriceHero } from "./PriceHero";
import { StatusNotice } from "./StatusNotice";
import { BelowMin } from "./StockCard";
import { StockGrid } from "./StockGrid";
import styles from "./ProductPhone.module.css";

const PriceBox = (): JSX.Element => {
  const state = useProduct();
  const { product } = state.file.value;
  return (
    <div class={styles.card}>
      <div class={styles.row}>
        <Thumb
          src={product.photoUrl}
          {...photoLabels(product)}
          onClick={(thumb) => photoMorph.open(thumb, () => (state.isTakingPhoto.value = true))}
        />
        <div class={styles.grow}>
          <div class={styles.name}>{product.name}</div>
          <div class={styles.quieter}>{`${product.brand} · ${product.supplier} · ${product.code}`}</div>
        </div>
      </div>
      <PriceHero hasLabel={false} />
      <MarkupPicker
        markups={state.data.settings.markups}
        value={state.markup.value}
        onChange={(markup) => (state.markup.value = markup)}
      />
    </div>
  );
};

const StockButtons = (): JSX.Element => {
  const state = useProduct();
  const navigate = useNavigate();
  return (
    <div class={styles.row}>
      <Button variant="soft" class={styles.grow} onClick={() => navigate("/count")}>
        Contar
      </Button>
      <Button variant="plain" class={styles.grow} onClick={() => (state.isWritingOff.value = true)}>
        Dar de baja
      </Button>
    </div>
  );
};

// The phone: the same as the computer in one column; what is not the price folds under «Datos» and
// «Historial», and «Agregar a la venta» stays at hand (docs/ux/maqueta/phone/product).
export const ProductPhone = (): JSX.Element => {
  const state = useProduct();
  const { product, status } = state.file.value;
  return (
    <div class={styles.stack}>
      <div>
        <StatusNotice />
      </div>
      <PriceBox />
      <StockGrid />
      <BelowMin />
      <ProductPricing
        product={product}
        markup={state.markup.value}
        lineDiscount={null}
        hasNotes={false}
        isInCard={false}
        label="Cómo sale"
        isGeneric
      />
      <PhoneData />
      <PhoneHistory />
      <StockButtons />
      <ActionBar>
        <AddToSaleButton productId={product.id} isDisabled={status === "notForSale"} hasIcon={false} />
      </ActionBar>
    </div>
  );
};
