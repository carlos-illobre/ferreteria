// CU-02 RF-CF-02 RF-CF-03
import type { JSX } from "preact";
import { Button, ErrorText, Icon, Input, Setting } from "@modules/ui-kit/client/ui/index";
import { isParamValueValid, paramProblemText } from "@shared/admin/paramValue";
import type { ParamCell } from "@shared/admin/types";
import { PaymentPill } from "@domain/PaymentPill/PaymentPill";
import { paymentLook, type PaymentLook } from "@domain/PaymentPill/paymentLook";
import { boxIds } from "../boxIds";
import { isUnitBefore, paramText, paramWithUnit } from "../paramText";
import { useAdmin } from "../useAdmin";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./ParamField.module.css";

export interface ParamFieldProps {
  cell: ParamCell;
  // One of a set: its name over the box, the boxes side by side; alone, a row with the box on the right.
  isOfSet?: boolean;
}

// Only when the value is not the initial one: which it was, or, just changed, the way back to it.
const Initial = ({ cell }: { cell: ParamCell }): JSX.Element | null => {
  const admin = useAdmin();
  const initial = paramText(cell, cell.initial);
  if (admin.typed.value[cell.id] === initial) return null;
  if (admin.typed.value[cell.id] === paramText(cell, admin.saved.value[cell.id]))
    return <span class={styles.initial}>{`Inicial ${paramWithUnit(cell, cell.initial)}`}</span>;
  return (
    <Button
      variant="plain"
      size="sm"
      icon="rotate-ccw"
      class={styles.back}
      onClick={() => admin.backToInitial(cell)}
    >
      {`Volver a ${paramWithUnit(cell, cell.initial)}`}
    </Button>
  );
};

// The unit inside the field: before the number for money, after it otherwise.
const unitProps = (cell: ParamCell): { affix?: string; suffix?: string } => {
  if (!cell.unit) return {};
  return isUnitBefore(cell.unit) ? { affix: cell.unit } : { suffix: cell.unit };
};

const Box = ({ cell }: { cell: ParamCell }): JSX.Element => {
  const admin = useAdmin();
  const text = admin.typed.value[cell.id];
  // «versiones» takes more than the number.
  const isLong = (cell.unit?.length ?? 0) > 5;
  return (
    <span class={`${styles.box} ${isLong ? styles.isLong : ""}`}>
      <Input
        id={boxIds.param(cell.id)}
        value={text}
        label={cell.name}
        maxLength={textLimits.number}
        isNumeric
        inputMode="decimal"
        isInvalid={!isParamValueValid(cell, text)}
        groupClass={styles.group}
        {...unitProps(cell)}
        onInput={(value) => admin.type(cell.id, value)}
      />
    </span>
  );
};

const Problem = ({ cell }: { cell: ParamCell }): JSX.Element | null => {
  const text = useAdmin().typed.value[cell.id];
  if (isParamValueValid(cell, text)) return null;
  return <ErrorText id={`${boxIds.param(cell.id)}-problem`}>{paramProblemText(cell, text)}</ErrorText>;
};

const Alone = ({ cell, look }: { cell: ParamCell; look: string | undefined }): JSX.Element => (
  <Setting
    name={cell.name}
    detail={
      <>
        {cell.desc}
        <Problem cell={cell} />
      </>
    }
    control={
      <span class={styles.control}>
        <Initial cell={cell} />
        <Box cell={cell} />
      </span>
    }
    class={`${styles.alone} ${look ?? ""}`}
  />
);

// A payment method with its fixed colour, as on every screen; any other value, its name.
const Name = ({ cell, pay }: { cell: ParamCell; pay: PaymentLook | undefined }): JSX.Element =>
  pay ? (
    <PaymentPill tone={pay.tone} class={styles.pay ?? ""}>
      <Icon name={pay.icon} size="s" />
      {cell.name}
    </PaymentPill>
  ) : (
    <span class={styles.name}>{cell.name}</span>
  );

const OfSet = ({ cell, look }: { cell: ParamCell; look: string | undefined }): JSX.Element => {
  const pay = Object.values(paymentLook).find(({ name }) => name === cell.name);
  return (
    <div class={`${styles.cell} ${pay ? styles.isLine : ""} ${look ?? ""}`}>
      <Name cell={cell} pay={pay} />
      <Box cell={cell} />
      <Initial cell={cell} />
      <Problem cell={cell} />
    </div>
  );
};

// One value of Parámetros.
export const ParamField = ({ cell, isOfSet }: ParamFieldProps): JSX.Element => {
  const look = useAdmin().changed.value.includes(cell) ? styles.isChanged : undefined;
  return isOfSet ? <OfSet cell={cell} look={look} /> : <Alone cell={cell} look={look} />;
};
