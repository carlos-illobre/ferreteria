// RF-GE-19 RF-US-04: the photo that came from the phone, to check it on the computer before it is used, or take another.
import type { JSX } from "preact";
import { ShutterRow } from "@modules/ui-kit/client/ui/index";
import { PhotoFigure } from "./PhotoFigure";

export interface SentShotProps {
  name: string;
  photoUrl: string;
  onAgain: () => void;
  onFile: (file: File) => void;
}

export const SentShot = ({ name, photoUrl, onAgain, onFile }: SentShotProps): JSX.Element => (
  <>
    <PhotoFigure
      src={photoUrl}
      alt={`La foto que sacó el celular: ${name}`}
      caption="¿Se ve bien? Si no, sacala de nuevo"
    />
    <ShutterRow name={name} shutterLabel="Sacarla de nuevo" isAgain onShoot={onAgain} onFile={onFile} />
  </>
);
