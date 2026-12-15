// CU-07 CU-08 RF-PR-01 RF-IN-07 RF-US-07
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@lib/theme/text.module.css";
import { ActionBar, Button, Card, CardBody, Stack, Thumb } from "@lib/ui/index";
import { MarkupPicker } from "@domain/MarkupPicker/MarkupPicker";
import { ProductPricing } from "@domain/ProductDetail/ProductPricing";
import { photoLabels } from "@domain/ProductPhoto/photoLabels";
import { AddToSaleButton } from "@domain/SaleAdd/AddToSaleButton";
import { useProductRecord } from "../useProductRecord";
import { PhoneData } from "./PhoneData";
import { PhoneHistory } from "./PhoneHistory";
import { PriceHero } from "./PriceHero";
import { StatusNotice } from "./StatusNotice";
import { BelowMin } from "./StockCard";
import { StockGrid } from "./StockGrid";
import styles from "./card.module.css";

const PriceBox = (): JSX.Element => {
  const record = useProductRecord();
  const { product } = record.file.value;
  return (
    <Card>
      <CardBody>
        <div class={styles.row}>
          <Thumb
            src={product.photoUrl}
            {...photoLabels(product)}
            onClick={() => (record.isTakingPhoto.value = true)}
          />
          <div class={text.grow}>
            <div class={text.row}>{product.name}</div>
            <div class={text.quieter}>{`${product.brand} · ${product.supplier} · ${product.code}`}</div>
          </div>
        </div>
        <PriceHero hasLabel={false} />
        <MarkupPicker
          markups={record.data.settings.markups}
          value={record.markup.value}
          onChange={(markup) => (record.markup.value = markup)}
        />
      </CardBody>
    </Card>
  );
};

const StockButtons = (): JSX.Element => {
  const record = useProductRecord();
  const navigate = useNavigate();
  return (
    <div class={styles.row}>
      <Button variant="soft" class={text.grow} onClick={() => navigate("/count")}>
        Contar
      </Button>
      <Button variant="plain" class={text.grow} onClick={() => (record.isWritingOff.value = true)}>
        Dar de baja
      </Button>
    </div>
  );
};

// The phone: the same as the computer in one column; what is not the price folds under «Datos» and
// «Historial», and «Agregar a la venta» stays at hand (docs/ux/maqueta/phone/product).
export const ProductPhone = (): JSX.Element => {
  const record = useProductRecord();
  const { product, status } = record.file.value;
  return (
    <Stack isStaggered>
      <div>
        <StatusNotice />
      </div>
      <PriceBox />
      <StockGrid />
      <BelowMin />
      <ProductPricing
        product={product}
        markup={record.markup.value}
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
    </Stack>
  );
};
