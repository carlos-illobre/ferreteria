// CU-07 RF-VE-10
import type { JSX } from "preact";
import { Button, Help, Icon, useViewport } from "@lib/ui/index";
import { barcodeGroups } from "@domain/BarcodeText/barcodeGroups";
import { useProduct } from "../useProduct";
import styles from "./card.module.css";
import data from "./ListDataCard.module.css";

// RF-VE-10: the codes the product is scanned by, from the list or associated; one more, scanning it.
export const BarcodeList = (): JSX.Element => {
  const state = useProduct();
  const isPhone = useViewport().isPhone.value;
  return (
    <>
      {!isPhone && (
        <div class={styles.row}>
          <span class={styles.groupHead}>Códigos de barras</span>
          <Help title="Códigos de barras">
            Los códigos que se escanearon para este producto. Si un código no se conoce, al escanearlo se
            elige el producto y queda asociado acá.
          </Help>
        </div>
      )}
      <div class={data.codes}>
        {state.file.value.barcodes.map(({ code, isFromList }) => (
          <div key={code} class={data.code}>
            <Icon name="barcode" size="s" />
            <span class={`${data.num} ${data.grow}`}>{barcodeGroups(code).join(" ")}</span>
            <span class={data.quieter}>{isFromList ? "de la lista" : "asociado"}</span>
          </div>
        ))}
        <Button variant="plain" size="sm" onClick={() => (state.isAssociating.value = true)}>
          <Icon name="plus" size="s" />
          Asociar otro código
        </Button>
      </div>
    </>
  );
};
