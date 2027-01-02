// RF-GE-19: a photo already taken, whole, where the camera was, with what goes on with it.
import type { JSX } from "preact";
import styles from "./PhotoWindow.module.css";

export interface PhotoFigureProps {
  src: string;
  alt: string;
  caption?: string;
}

export const PhotoFigure = ({ src, alt, caption }: PhotoFigureProps): JSX.Element => (
  <figure class={`${styles.view} ${styles.sent}`}>
    <img src={src} alt={alt} />
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
);
