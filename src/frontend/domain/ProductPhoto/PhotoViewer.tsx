// RF-IN-11 RNF-08 RF-US-22
import type { JSX } from "preact";
import { Button, Icon, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { canDo } from "../Access/canDo";
import styles from "./ProductPhoto.module.css";

export interface PhotoViewerProps {
  product: Product & { photoUrl: string };
  onRetake: () => void;
  onDelete: () => void;
  onClose: () => void;
}

// The photo, enlarged, with the button to update it with a new one (docs/ux/lineamientos.md, photo
// rule [SI]), as a dialog on the computer and a sheet on the phone. A new one, and deleting it, ask for «Cambiar productos».
export const PhotoViewer = (props: PhotoViewerProps): JSX.Element => {
  const { product, onRetake, onDelete, onClose } = props;
  const canEdit = canDo("products.edit");
  const remove = canEdit && (
    <Button variant="plain" icon="trash-2" onClick={onDelete}>
      Borrar la foto
    </Button>
  );
  const foot = (
    <OverlayFoot back={{ label: "Cerrar", onClick: onClose }} start={remove}>
      {canEdit && (
        <Button data-shortcut="window.main" variant="soft" onClick={onRetake}>
          <Icon name="camera" size="s" />
          Sacarle otra foto
        </Button>
      )}
    </OverlayFoot>
  );
  return (
    <Overlay
      title="La foto"
      subtitle={product.name}
      icon="image"
      isIconDesktopOnly
      width={500}
      foot={foot}
      onClose={onClose}
    >
      <img src={product.photoUrl} alt={`Foto de ${product.name}`} class={styles.big} />
    </Overlay>
  );
};
