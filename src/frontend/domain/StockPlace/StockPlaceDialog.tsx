// CU-08 CU-11 RF-IN-06 RF-IN-07 RNF-08
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import {
  Button,
  Field,
  Input,
  Overlay,
  OverlayFoot,
  saveWithUndo,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import type { StockPlace } from "@shared/catalog/types";
import type { Product, SaleUnit } from "@shared/sell/types";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./StockPlaceDialog.module.css";

export interface StockPlaceDialogProps {
  product: Product;
  place: StockPlace;
  onSave: (place: StockPlace) => void;
  onClose: () => void;
}

const minOf = (text: string): number | null => {
  const value = Number.parseFloat(text.replace(",", "."));
  return Number.isNaN(value) ? null : value;
};

interface PlaceFieldsProps {
  unit: SaleUnit | null;
  location: string;
  min: string;
  onLocation: (value: string) => void;
  onMin: (value: string) => void;
  onSave: () => void;
}

const PlaceFields = (props: PlaceFieldsProps): JSX.Element => (
  <div class={styles.stack}>
    <Field label="Dónde está en el local" for="place-location">
      <Input
        id="place-location"
        value={props.location}
        maxLength={textLimits.location}
        placeholder="Ej.: Pasillo 4 · Estante A"
        onInput={props.onLocation}
        onEnter={props.onSave}
      />
    </Field>
    <Field label={`Stock mínimo, en ${props.unit ?? "unidades"}`} for="place-min">
      <Input
        id="place-min"
        value={props.min}
        maxLength={textLimits.number}
        placeholder="Sin mínimo"
        isNumeric
        inputMode="decimal"
        onInput={props.onMin}
        onEnter={props.onSave}
      />
    </Field>
    <p class={styles.note}>
      Los dos son opcionales. Debajo del mínimo, el producto aparece sugerido al armar el pedido.
    </p>
  </div>
);

const PlaceFoot = ({ onSave, onClose }: { onSave: () => void; onClose: () => void }): JSX.Element => (
  <OverlayFoot back={{ onClick: onClose }}>
    <Button data-shortcut="window.main" variant="soft" onClick={onSave}>
      Guardar
    </Button>
  </OverlayFoot>
);

const savePlace = ({ place, onSave }: StockPlaceDialogProps, next: StockPlace): void =>
  void saveWithUndo({
    save: onSave,
    before: place,
    after: next,
    text: "Se guardó la ubicación y el mínimo",
    isOk: true,
    undoneText: "Volvieron la ubicación y el mínimo de antes",
  });

const initialMin = ({ minStock }: StockPlace): string => (minStock === null ? "" : formatDecimal(minStock));

// «Ubicación y mínimo»: one form, the same from the product and from Inventario; both optional
// (docs/ux/lineamientos.md). Saving offers «Deshacer» (RNF-08).
export const StockPlaceDialog = (props: StockPlaceDialogProps): JSX.Element => {
  const { product, onClose } = props;
  // As it opened: if its unit changes meanwhile, what is typed is still in the one shown (RF-VE-18).
  const [{ place, unit }] = useState({ place: props.place, unit: product.unit });
  const isPhone = useViewport().isPhone.value;
  const [location, setLocation] = useState(place.location ?? "");
  const [min, setMin] = useState(initialMin(place));
  const save = (): void => {
    onClose();
    savePlace({ ...props, place }, { ...place, location: location.trim() || null, minStock: minOf(min) });
  };
  return (
    <Overlay
      title="Ubicación y mínimo"
      icon="map-pin"
      isIconDesktopOnly
      {...(isPhone ? {} : { subtitle: product.name })}
      foot={<PlaceFoot onSave={save} onClose={onClose} />}
      onClose={onClose}
    >
      <PlaceFields
        unit={unit}
        location={location}
        min={min}
        onLocation={setLocation}
        onMin={setMin}
        onSave={save}
      />
    </Overlay>
  );
};
