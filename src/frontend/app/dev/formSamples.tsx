// Dev gallery: the form fields and their states.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import {
  Button,
  Check,
  ErrorText,
  GoRow,
  Input,
  Pill,
  RemovableChip,
  Skeleton,
  Tile,
} from "@modules/ui-kit/client/ui/index";
import { RawIcon } from "./RawIcon";
import { textLimits } from "@shared/bounds/textLimits";
import text from "./UiGallery.module.css";

const noop = (): void => undefined;

// Expenses: the new fixed cost.
export const CheckSample = (): JSX.Element => {
  const [isChecked, setIsChecked] = useState(false);
  return (
    <Check isChecked={isChecked} onChange={setIsChecked}>
      Se repite todos los meses
    </Check>
  );
};

// Admin: an invalid value, the categories and a value with its unit after it.
export const ErrorSample = (): JSX.Element => <ErrorText>Tiene que ser 0 o más</ErrorText>;

export const ChipSample = (): JSX.Element => (
  <RemovableChip removeLabel="Sacar Alquiler" onRemove={noop}>
    Alquiler
  </RemovableChip>
);

export const InputSample = (): JSX.Element => {
  const [value, setValue] = useState("-1");
  return (
    <Input
      value={value}
      maxLength={textLimits.number}
      isNumeric
      suffix="días"
      isInvalid
      label="Días"
      onInput={setValue}
    />
  );
};

// Customer: the invoice of the customer.
export const PillSample = (): JSX.Element => (
  <Pill tone="brand" size="lg" class={text.pillLg}>
    <RawIcon name="receipt" size={14} />
    Factura A · CUIT 30-12345678-9
  </Pill>
);

// Sales: the confirmation of a void.
export const DangerSample = (): JSX.Element => <Button variant="dangerStrong">Anular la venta</Button>;

// Receive: reading the photo.
export const SkeletonSample = (): JSX.Element => <Skeleton />;

// Anomalies: a provisional product.
export const GoRowSample = (): JSX.Element => (
  <GoRow icon="package" detail="IXNOVA · 00TN8T · parecido al 92 %" onClick={noop}>
    <span class={text.row}>Tarugo nylon 8 mm con tope x 100</span>
  </GoRow>
);

export const TileSample = (): JSX.Element => <Tile icon="package-plus" tone="muted" size="lg" iconSize="l" />;

export const TilesSample = (): JSX.Element => (
  <div style={{ display: "flex", gap: "8px" }}>
    {(["brand", "muted", "action", "danger", "urgent", "success"] as const).map((tone) => (
      <Tile key={tone} icon="package" tone={tone} />
    ))}
  </div>
);
