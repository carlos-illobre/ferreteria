// CU-11 RF-IN-04 RNF-08
import type { JSX } from "preact";
import { Button, Icon, useAfterDelay, useViewport } from "@lib/ui/index";
import { useCount } from "../useCount";
import text from "./countText.module.css";
import styles from "./Pad.module.css";

// «Guardar y seguir»: off while nothing is scanned; a slow save shows the wheel.
export const SaveButton = (): JSX.Element => {
  const count = useCount();
  const isPhone = useViewport().isPhone.value;
  const isBusy = useAfterDelay(count.isSaving.value);
  return (
    <Button
      variant="primary"
      size="lg"
      isBlock={!isPhone}
      isBusy={isBusy}
      isDisabled={!count.product.value}
      class={isPhone ? text.grow : undefined}
      onClick={() => void count.save()}
    >
      {!isPhone && <Icon name="check" />}
      <span class={styles.label}>Guardar y seguir</span>
    </Button>
  );
};
