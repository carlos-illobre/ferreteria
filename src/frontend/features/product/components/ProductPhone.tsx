// CU-07 CU-08 RF-PR-01 RF-IN-07 RF-US-07 RF-US-22
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { ActionBar, Button, Card, CardBody, Stack, Thumb } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { ProductPricing } from "@domain/ProductDetail/ProductPricing";
import { photoTap } from "@domain/ProductPhoto/photoTap";
import { DoubtPill } from "@domain/ProductRow/DoubtPill";
import { SupplierRow } from "@domain/ProductRow/SupplierRow";
import { SaleUnitField } from "@domain/SaleUnit/SaleUnitField";
import { AddToSaleButton } from "@domain/SaleAdd/AddToSaleButton";
import { withMin } from "../withMin";
import { useProductRecord } from "../useProductRecord";
import { PhoneData } from "./PhoneData";
import { PhoneHistory } from "./PhoneHistory";
import { PriceHero } from "./PriceHero";
import { RecordMarkup } from "./RecordMarkup";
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
          <Thumb src={product.photoUrl} {...photoTap(product, () => (record.isTakingPhoto.value = true))} />
          <div class={text.grow}>
            <div class={text.row}>{product.name}</div>
            <div class={text.quieter}>{`${product.brand} · ${product.supplier} · ${product.code}`}</div>
            <DoubtPill product={product} />
          </div>
        </div>
        <PriceHero hasLabel={false} />
        <RecordMarkup />
        <SaleUnitField product={withMin(record.file.value)} onChoose={record.chooseUnit} />
      </CardBody>
    </Card>
  );
};

// Counting opens Inventario («Contar stock»); writing off asks for «Cambiar productos».
const StockButtons = (): JSX.Element | null => {
  const record = useProductRecord();
  const navigate = useNavigate();
  const [canCount, canWriteOff] = [canDo("count.save"), canDo("products.edit")];
  if (!canCount && !canWriteOff) return null;
  return (
    <div class={styles.row}>
      {canCount && (
        <Button variant="soft" class={text.grow} onClick={() => navigate("/count")}>
          Contar
        </Button>
      )}
      {canWriteOff && (
        <Button variant="plain" class={text.grow} onClick={() => (record.isWritingOff.value = true)}>
          Dar de baja
        </Button>
      )}
    </div>
  );
};

// The phone: the same as the computer in one column; what is not the price folds under «Datos» and
// «Historial», and «Agregar a la venta» stays at hand.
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
      <SupplierRow product={product} isInCard={false} onDoubt={record.markDoubt} />
      <PhoneData />
      <PhoneHistory />
      <StockButtons />
      {canDo("sell.charge") && (
        <ActionBar>
          <AddToSaleButton productId={product.id} isNotForSale={status === "notForSale"} hasIcon={false} />
        </ActionBar>
      )}
    </Stack>
  );
};
