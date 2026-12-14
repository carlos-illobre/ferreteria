// CU-08 CU-11 RF-IN-06 RF-IN-07 RNF-08
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatDecimal } from "@lib/format/formatDecimal";
import { Button, Field, Input, Overlay, showToast, useViewport } from "@lib/ui/index";
import type { StockPlace } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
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
  product: Product;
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
        placeholder="Ej.: Pasillo 4 · Estante A"
        onInput={props.onLocation}
        onEnter={props.onSave}
      />
    </Field>
    <Field label={`Stock mínimo, en ${props.product.unit ?? "unidades"}`} for="place-min">
      <Input
        id="place-min"
        value={props.min}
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
  <>
    <Button variant="plain" onClick={onClose}>
      Cancelar
    </Button>
    <span class={styles.spacer} />
    <Button variant="soft" onClick={onSave}>
      Guardar
    </Button>
  </>
);

const saveWithUndo = ({ place, onSave }: StockPlaceDialogProps, next: StockPlace): void => {
  onSave(next);
  const undo = (): void => {
    onSave(place);
    showToast({ text: "Volvieron la ubicación y el mínimo de antes", icon: "undo-2" });
  };
  showToast({ text: "Se guardó la ubicación y el mínimo", isOk: true, onUndo: undo });
};

const initialMin = ({ minStock }: StockPlace): string => (minStock === null ? "" : formatDecimal(minStock));

// «Ubicación y mínimo»: one form, the same from the product and from Inventario; both optional
// (docs/ux/lineamientos.md; docs/ux/maqueta/fb.js FB.locMin). Saving offers «Deshacer» (RNF-08).
export const StockPlaceDialog = (props: StockPlaceDialogProps): JSX.Element => {
  const { product, place, onClose } = props;
  const isPhone = useViewport().isPhone.value;
  const [location, setLocation] = useState(place.location ?? "");
  const [min, setMin] = useState(initialMin(place));
  const save = (): void => {
    onClose();
    saveWithUndo(props, { location: location.trim() || null, minStock: minOf(min) });
  };
  return (
    <Overlay
      title="Ubicación y mínimo"
      icon={isPhone ? undefined : "map-pin"}
      {...(isPhone ? {} : { subtitle: product.name })}
      foot={<PlaceFoot onSave={save} onClose={onClose} />}
      onClose={onClose}
    >
      <PlaceFields
        product={product}
        location={location}
        min={min}
        onLocation={setLocation}
        onMin={setMin}
        onSave={save}
      />
    </Overlay>
  );
};
