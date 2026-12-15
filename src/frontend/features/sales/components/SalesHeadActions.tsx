// CU-10 RF-VE-05 RF-VE-12
import type { JSX } from "preact";
import { Button, Fill, Help, Icon, useViewport } from "@lib/ui/index";
import { useSales } from "../useSales";
import styles from "./SalesHeadActions.module.css";

interface ActionProps {
  variant: "soft" | "plain";
  size: "sm" | "md";
  class?: string | undefined;
}

const PaperButton = (props: ActionProps): JSX.Element => {
  const { layer } = useSales();
  return (
    <Button {...props} onClick={() => (layer.value = { kind: "paper" })}>
      <Icon name="calendar-clock" size="s" />
      Cargar ventas en papel
    </Button>
  );
};

const OtherDayButton = (props: ActionProps): JSX.Element => {
  const { dayAnchor } = useSales();
  return (
    <Button {...props} onClick={(event) => (dayAnchor.value = event.currentTarget as HTMLElement)}>
      <Icon name="history" size="s" />
      Ver otro día
    </Button>
  );
};

const MoreHelp = (): JSX.Element => (
  <Help title="Qué hace cada una" width={360} label="Qué hace cada acción">
    <p>
      <b>Cargar ventas en papel.</b> Carga juntas las ventas que se anotaron en papel en un día (por ejemplo,
      sin luz o sin internet), a mano o desde una foto del cuaderno.
    </p>
    <p>
      <b>Ver otro día.</b> Muestra las ventas y la caja de un día anterior.
    </p>
  </Help>
);

// The screen's actions in the header (no «…» menu, docs/ux/lineamientos.md; kit/frame.js
// data-dots-item): on the computer the paper sales are a button and «Ver otro día» goes next to the
// title, with a «?»; on the phone, both in a row under the title.
export const SalesHeadActions = (): JSX.Element => {
  if (useViewport().isPhone.value)
    return (
      <Fill name="head-more">
        <PaperButton variant="soft" size="sm" class={styles.phone} />
        <OtherDayButton variant="soft" size="sm" class={styles.phone} />
      </Fill>
    );
  return (
    <>
      <Fill name="head-more">
        <OtherDayButton variant="plain" size="sm" class={styles.more} />
        <MoreHelp />
      </Fill>
      <Fill name="head-actions">
        <PaperButton variant="soft" size="md" />
      </Fill>
    </>
  );
};
