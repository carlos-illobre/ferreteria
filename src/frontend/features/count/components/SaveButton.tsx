// CU-11 RF-IN-04 RNF-08
import type { JSX } from "preact";
import { Button, useAfterDelay, useViewport } from "@lib/ui/index";
import text from "@lib/theme/text.module.css";
import { useCount } from "../useCount";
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
      icon={isPhone ? undefined : "check"}
      isBusy={isBusy}
      isDisabled={!count.product.value}
      class={isPhone ? text.grow : undefined}
      onClick={() => void count.save()}
    >
      <span class={styles.label}>Guardar y seguir</span>
    </Button>
  );
};
