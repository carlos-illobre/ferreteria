// RF-IN-11 RF-US-04 RF-US-06 ADR-0030 §2: on the computer, a product's photo with the linked phone: how to connect one,
// the wait for its photo, and what to do if its camera was closed without one. A saved image still works.
import type { JSX } from "preact";
import { Button, FilePick, Icon } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { PhoneWait } from "../BarcodeScanner/PhoneWait";
import type { ScanChoice } from "../BarcodeScanner/useScanVia";
import { phoneConnect } from "../LinkedPhone/phoneConnect";
import { usePhonePhoto, type PhoneWaitStep } from "../LinkedPhone/usePhonePhoto";
import { pickImage } from "./pickImage";
import styles from "./ProductPhoto.module.css";

export interface PhoneShotProps {
  product: Product;
  choice: ScanChoice;
  onPhoto: (photo: Blob) => void;
  // A saved image is used as it is.
  onUse: (photoUrl: string) => void;
}

const notTaken: Record<Exclude<PhoneWaitStep, "waiting">, string> = {
  closed: "En el celular se cerró la cámara sin sacar la foto.",
  failed: "No se pudo abrir la cámara del celular.",
};

const Wait = ({ product, choice, onPhoto }: PhoneShotProps): JSX.Element => {
  const isWaiting = choice.via === "phone";
  const { step, askAgain } = usePhonePhoto({ productId: product.id, isWaiting, onPhoto });
  if (step === "waiting")
    return (
      <PhoneWait title="Sacá la foto con el celular">
        En el celular se abrió la cámara. La foto aparece acá para que la revises.
      </PhoneWait>
    );
  return (
    <div class={styles.notTaken} role="alert">
      <Icon name="smartphone" size="l" />
      <span>{notTaken[step]}</span>
      <Button icon="smartphone" onClick={askAgain}>
        Pedirla de nuevo
      </Button>
    </div>
  );
};

export const PhoneShot = (props: PhoneShotProps): JSX.Element => {
  const { product, choice, onUse } = props;
  const Connect = phoneConnect.View;
  return (
    <>
      {choice.via === "connect" && Connect ? (
        <Connect todo="sacá la foto" isLinked={choice.phoneOwner !== null} onLinked={choice.toPhone} />
      ) : (
        <Wait {...props} />
      )}
      <div class={styles.fileRow}>
        <span class={styles.name}>{product.name}</span>
        <FilePick accept="image/*" variant="plain" onFile={(file) => pickImage(file, onUse)}>
          <Icon name="upload" size="s" />
          Elegir un archivo
        </FilePick>
      </div>
    </>
  );
};
