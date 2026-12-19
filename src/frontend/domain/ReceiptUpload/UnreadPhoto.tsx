// CU-18 RF-GE-10 RNF-31
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { UnreadNotice } from "./UnreadNotice";
import styles from "./UnreadPhoto.module.css";

export interface UnreadPhotoProps {
  photo: Blob;
}

// The photo was not read (no AI chosen yet): it stays in sight above the form that is typed from it; a tap
// enlarges it to read the small print, another one brings it back.
export const UnreadPhoto = ({ photo }: UnreadPhotoProps): JSX.Element => {
  const [url, setUrl] = useState<string | null>(null);
  const [isBig, setIsBig] = useState(false);
  useEffect(() => {
    const own = URL.createObjectURL(photo);
    setUrl(own);
    return () => URL.revokeObjectURL(own);
  }, [photo]);
  return (
    <div class={styles.unread}>
      <UnreadNotice />
      <button
        type="button"
        class={`${styles.photo} ${isBig ? styles.isBig : ""}`}
        aria-label={isBig ? "Ver la foto más chica" : "Ver la foto grande"}
        aria-pressed={isBig}
        onClick={() => setIsBig(!isBig)}
      >
        {url && <img src={url} alt="La foto" />}
      </button>
    </div>
  );
};
