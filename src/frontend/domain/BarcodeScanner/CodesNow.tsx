// RF-VE-10
import type { JSX } from "preact";
import { BarcodeText } from "../BarcodeText/BarcodeText";
import { RemoveCodeButton } from "../BarcodeButton/RemoveCodeButton";
import styles from "./CodesNow.module.css";

export interface CodesNowProps {
  productName: string;
  codes: string[];
  onRemove: (code: string) => void;
}

// The codes a product already has, each with what takes it off; nothing without any.
export const CodesNow = ({ productName, codes, onRemove }: CodesNowProps): JSX.Element | null =>
  codes.length ? (
    <div class={styles.codes}>
      <span class={styles.title}>{codes.length > 1 ? "Códigos de ahora" : "Código de ahora"}</span>
      {codes.map((code) => (
        <div key={code} class={styles.row}>
          <BarcodeText code={code} />
          <RemoveCodeButton hasText code={code} productName={productName} onRemove={() => onRemove(code)} />
        </div>
      ))}
    </div>
  ) : null;
