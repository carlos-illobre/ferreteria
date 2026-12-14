// RF-IN-11 RNF-08
import type { JSX } from "preact";
import { useEntersByTransition } from "@lib/motion/useEntersByTransition";
import { Button, Icon, Overlay, useViewport } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import styles from "./ProductPhoto.module.css";

export interface PhotoViewerProps {
  product: Product & { photoUrl: string };
  onRetake: () => void;
  onClose: () => void;
}

// The photo, enlarged, with the button to update it with a new one (docs/ux/lineamientos.md, photo
// rule [SI]). The mockup does not draw this window: it follows the kit's dialog and sheet.
export const PhotoViewer = ({ product, onRetake, onClose }: PhotoViewerProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  // Grown from the thumbnail by the transition, it skips its own entrance.
  const isMorphed = useEntersByTransition("photo");
  const foot = (
    <>
      <Button variant="plain" onClick={onClose}>
        Cerrar
      </Button>
      <span class={styles.spacer} />
      <Button variant="soft" onClick={onRetake}>
        <Icon name="camera" size="s" />
        Sacarle otra foto
      </Button>
    </>
  );
  return (
    <Overlay
      title="La foto"
      subtitle={product.name}
      icon={isPhone ? undefined : "image"}
      width={440}
      foot={foot}
      onClose={onClose}
    >
      <img
        src={product.photoUrl}
        alt={`Foto de ${product.name}`}
        class={`${styles.big} ${isMorphed ? styles.isMorphed : ""}`}
        data-photo-big
      />
    </Overlay>
  );
};
