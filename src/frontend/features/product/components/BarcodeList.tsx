// CU-07 RF-VE-10 RF-US-22
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, GroupHead, Help, Icon, useViewport } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { RemoveCodeButton } from "@domain/BarcodeButton/RemoveCodeButton";
import { barcodeGroups } from "@domain/BarcodeText/barcodeGroups";
import { useProductRecord } from "../useProductRecord";
import styles from "./card.module.css";
import codes from "./BarcodeList.module.css";

// RF-VE-10: the codes the product is scanned by, from the list or associated; one more, scanning it.
export const BarcodeList = (): JSX.Element => {
  const record = useProductRecord();
  const isPhone = useViewport().isPhone.value;
  return (
    <>
      {!isPhone && (
        <div class={styles.row}>
          <GroupHead as="span" isFlush>
            Códigos de barras
          </GroupHead>
          <Help title="Códigos de barras">
            Los códigos que se escanearon para este producto. Si un código no se conoce, al escanearlo se
            elige el producto y queda asociado acá.
          </Help>
        </div>
      )}
      <div class={codes.codes}>
        {record.file.value.barcodes.map(({ code, isFromList }) => (
          <div key={code} class={codes.code}>
            <Icon name="barcode" size="s" />
            <span class={codes.said}>
              <span class={text.num}>{barcodeGroups(code).join(" ")}</span>
              <span class={text.quieter}>{isFromList ? "de la lista" : "asociado"}</span>
            </span>
            <RemoveCodeButton
              code={code}
              productName={record.file.value.product.name}
              onRemove={() => record.removeBarcode(code)}
            />
          </div>
        ))}
        {canDo("products.edit") && (
          <Button variant="plain" size="sm" icon="plus" onClick={() => (record.isAssociating.value = true)}>
            Asociar otro código
          </Button>
        )}
      </div>
    </>
  );
};
