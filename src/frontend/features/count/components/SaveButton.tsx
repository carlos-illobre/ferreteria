// CU-11 RF-IN-04 RNF-08
import type { JSX } from "preact";
import { Button, useViewport } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { useCount } from "../useCount";
import { whyNotSaved } from "../whyNotSaved";
import styles from "./Pad.module.css";

// «Guardar»: off while nothing is scanned, and once saved until something else is typed; the count shows at once and is sent later (ADR-0027 §3).
export const SaveButton = (): JSX.Element => {
  const count = useCount();
  const isPhone = useViewport().isPhone.value;
  return (
    <Button
      variant="primary"
      size="lg"
      isBlock={!isPhone}
      icon={isPhone ? undefined : "check"}
      offWhy={whyNotSaved(count)}
      class={isPhone ? text.grow : undefined}
      data-shortcut="count.save"
      onClick={count.save}
    >
      <span class={styles.label}>Guardar</span>
    </Button>
  );
};
