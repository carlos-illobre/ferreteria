// CU-06 CU-07 CU-08 RF-VE-10 RF-IN-06 RF-IN-07 RF-IN-08 RF-IN-11 RF-IN-12 RF-PR-01 RF-PR-02 RF-PR-04 RF-PR-05 RF-PR-09 RF-LP-07 RF-LP-13 RF-LP-14 RF-LP-15 RF-CO-08 RF-US-07
import type { JSX } from "preact";
import { useRoute } from "preact-iso";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Empty, useScreenTitle, useViewport } from "@modules/ui-kit/client/ui/index";
import { getProductData } from "./api";
import { ProductDesktop } from "./components/ProductDesktop";
import { ProductHeadActions } from "./components/ProductHeadActions";
import { ProductLayers } from "./components/ProductLayers";
import { ProductPhone } from "./components/ProductPhone";
import { createProductRecord } from "./createProductRecord";
import { productRecordActions } from "./productRecordActions";
import { ProductRecordContext, type ProductRecordStore } from "./ProductRecordContext";

// null when there is no such product.
const loadRecord = async (id: string): Promise<ProductRecordStore | null> => {
  const data = await getProductData(id);
  if (!data) return null;
  const store = createProductRecord(data);
  return { ...store, ...productRecordActions(store) };
};

const Loaded = ({ record }: { record: ProductRecordStore }): JSX.Element => {
  useScreenTitle(record.file.value.shortName);
  return (
    <ProductRecordContext.Provider value={record}>
      <ProductHeadActions />
      {useViewport().isPhone.value ? <ProductPhone /> : <ProductDesktop />}
      <ProductLayers />
    </ProductRecordContext.Provider>
  );
};

// A product's own screen: all that is known of it, its price explained, and add it to the sale.
export const ProductScreen = (): JSX.Element | null => {
  const id = useRoute().params["id"] ?? "";
  const record = useLoaded(() => loadRecord(id), [id]);
  if (record === undefined) return null;
  if (record === null) return <Empty icon="package-search" title="No encontramos ese producto" />;
  return <Loaded record={record} />;
};
