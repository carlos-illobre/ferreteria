// CU-02 RF-CF-02 RF-CF-03
import type { JSX } from "preact";
import { Button, ErrorText, Icon, Input } from "@lib/ui/index";
import { isParamValueValid, readParamValue } from "@shared/admin/paramValue";
import type { ParamCell } from "@shared/admin/types";
import { isUnitBefore, paramText, paramWithUnit } from "../paramText";
import { useAdmin } from "../useAdmin";
import styles from "./ParamField.module.css";

export interface ParamFieldProps {
  cell: ParamCell;
  // A value alone takes the whole row on the phone.
  isSingle?: boolean;
}

const errorOf = (cell: ParamCell, text: string): string => {
  const value = readParamValue(cell, text);
  return value === null || cell.min === undefined
    ? "Tiene que ser un número"
    : `Tiene que ser ${cell.min} o más`;
};

// Under the field: its initial value, or, once changed, the way back to it (admin.html cell).
const Foot = ({ cell, isChanged }: { cell: ParamCell; isChanged: boolean }): JSX.Element => {
  const admin = useAdmin();
  const isInitial = admin.typed.value[cell.id] === paramText(cell, cell.initial);
  if (!isChanged || isInitial)
    return <span class={styles.initial}>{`Inicial ${paramWithUnit(cell, cell.initial)}`}</span>;
  return (
    <Button variant="plain" size="sm" class={styles.back} onClick={() => admin.backToInitial(cell)}>
      <Icon name="rotate-ccw" size="s" />
      {`Volver a ${paramWithUnit(cell, cell.initial)}`}
    </Button>
  );
};

// The unit inside the field: before the number for money, after it otherwise.
const unitProps = (cell: ParamCell): { affix?: string; suffix?: string } => {
  if (!cell.unit) return {};
  return isUnitBefore(cell.unit) ? { affix: cell.unit } : { suffix: cell.unit };
};

const Field = ({ cell, text, isValid }: { cell: ParamCell; text: string; isValid: boolean }): JSX.Element => {
  const admin = useAdmin();
  return (
    <div class={styles.box}>
      <Input
        value={text}
        label={cell.name}
        isNumeric
        inputMode="decimal"
        isInvalid={!isValid}
        {...unitProps(cell)}
        onInput={(value) => admin.type(cell.id, value)}
      />
    </div>
  );
};

const classOf = (isSingle: boolean | undefined, isChanged: boolean): string =>
  [styles.cell, isSingle ? styles.single : "", isChanged ? styles.isChanged : ""].join(" ");

// One value in its own tile: name on top, the field the tile's width and the initial value under it.
// The tiles measure the same and go in a grid, so the fields line up by row.
export const ParamField = ({ cell, isSingle }: ParamFieldProps): JSX.Element => {
  const admin = useAdmin();
  const text = admin.typed.value[cell.id] ?? "";
  const isValid = isParamValueValid(cell, text);
  const isChanged = admin.changed.value.includes(cell);
  return (
    <div class={classOf(isSingle, isChanged)}>
      <span class={styles.name}>{cell.name}</span>
      {cell.desc && <span class={styles.desc}>{cell.desc}</span>}
      <div class={styles.foot}>
        <Field cell={cell} text={text} isValid={isValid} />
        <Foot cell={cell} isChanged={isChanged} />
        {!isValid && <ErrorText>{errorOf(cell, text)}</ErrorText>}
      </div>
    </div>
  );
};
