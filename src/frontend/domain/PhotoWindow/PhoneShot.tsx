// RF-GE-19 RF-US-04 RF-US-06 ADR-0030 §2: on the computer, the photo with the linked phone: how to connect one,
// the wait for its photo, and what to do if its camera was closed without one. A saved image still works.
import type { JSX } from "preact";
import { Button, FilePick, Icon } from "@modules/ui-kit/client/ui/index";
import { AskCamera } from "../BarcodeScanner/AskCamera";
import { PhoneWait } from "../BarcodeScanner/PhoneWait";
import type { ScanChoice } from "../BarcodeScanner/useScanVia";
import { phoneConnect } from "../LinkedPhone/phoneConnect";
import type { PhonePhoto, PhoneWaitStep } from "../LinkedPhone/usePhonePhoto";
import styles from "./PhotoWindow.module.css";

export interface PhoneShotProps {
  name: string;
  choice: ScanChoice;
  phone: PhonePhoto;
  onFile: (file: File) => void;
}

const notTaken: Record<Exclude<PhoneWaitStep, "waiting">, string> = {
  closed: "En el celular se cerró la cámara sin sacar la foto.",
  failed: "No se pudo abrir la cámara del celular.",
};

const Wait = ({ step, askAgain }: PhonePhoto): JSX.Element => {
  const again = (
    <Button icon="smartphone" onClick={askAgain}>
      Pedirla de nuevo
    </Button>
  );
  if (step === "waiting")
    return (
      <PhoneWait title="Sacá la foto con el celular" action={again}>
        En el celular se abrió la cámara. La foto aparece acá para que la revises.
      </PhoneWait>
    );
  return (
    <div class={styles.notTaken} role="alert">
      <Icon name="smartphone" size="l" />
      <span>{notTaken[step]}</span>
      {again}
    </div>
  );
};

// Which camera, how to connect the phone, or the wait for it.
const PhoneSide = ({ choice, phone }: Pick<PhoneShotProps, "choice" | "phone">): JSX.Element => {
  const Connect = phoneConnect.View;
  if (choice.via === "ask") return <AskCamera choice={choice} />;
  if (choice.via === "connect" && Connect)
    return <Connect todo="sacá la foto" isLinked={choice.phoneOwner !== null} onLinked={choice.toPhone} />;
  return <Wait {...phone} />;
};

export const PhoneShot = ({ name, choice, phone, onFile }: PhoneShotProps): JSX.Element => {
  return (
    <>
      <PhoneSide choice={choice} phone={phone} />
      <div class={styles.fileRow}>
        <span class={styles.name}>{name}</span>
        <FilePick accept="image/*" variant="plain" onFile={onFile}>
          <Icon name="upload" size="s" />
          Elegir un archivo
        </FilePick>
      </div>
    </>
  );
};
