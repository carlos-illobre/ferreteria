// RF-IN-11 RF-US-04: the photo that came from the phone, to check it on the computer before it is used, or take another.
import type { JSX } from "preact";
import { ShutterRow } from "@modules/ui-kit/client/ui/index";
import { pickImage } from "./pickImage";
import styles from "./ProductPhoto.module.css";

export interface SentShotProps {
  name: string;
  photoUrl: string;
  onAgain: () => void;
  // A saved image is used as it is.
  onUse: (photoUrl: string) => void;
}

export const SentShot = ({ name, photoUrl, onAgain, onUse }: SentShotProps): JSX.Element => (
  <>
    <figure class={`${styles.view} ${styles.sent}`}>
      <img src={photoUrl} alt={`La foto de ${name} que sacó el celular`} />
      <figcaption>¿Se ve bien? Si no, sacala de nuevo</figcaption>
    </figure>
    <ShutterRow
      name={name}
      shutterLabel="Sacarla de nuevo"
      isAgain
      onShoot={onAgain}
      onFile={(file) => pickImage(file, onUse)}
    />
  </>
);
