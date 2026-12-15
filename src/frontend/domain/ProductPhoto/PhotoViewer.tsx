// RF-IN-11 RNF-08
import type { JSX } from "preact";
import { Button, Icon, Overlay, OverlayFoot } from "@lib/ui/index";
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
  const foot = (
    <OverlayFoot back={{ label: "Cerrar", onClick: onClose }}>
      <Button variant="soft" onClick={onRetake}>
        <Icon name="camera" size="s" />
        Sacarle otra foto
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title="La foto"
      subtitle={product.name}
      icon="image"
      isIconDesktopOnly
      width={440}
      foot={foot}
      onClose={onClose}
    >
      <img src={product.photoUrl} alt={`Foto de ${product.name}`} class={styles.big} />
    </Overlay>
  );
};
