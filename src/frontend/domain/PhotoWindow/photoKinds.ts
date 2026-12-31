// RF-GE-19 ADR-0026 §1: what each photo says and asks for, on the computer's window and on the phone that takes it for the
// computer: the one place where they are named.
import { imageSizes } from "@lib/image/imageSizes";
import type { ImageSize } from "@lib/image/imageSizes";
import type { PhotoPurpose } from "@shared/phonePhoto/types";

export interface PhotoKind {
  title: string;
  // Over the camera, how to frame it.
  hint: string;
  // Next to the shutter; a product's own name goes in its place.
  name: string;
  // How much the phone shrinks it before it goes to the computer.
  size: ImageSize;
}

export const photoKinds: Record<PhotoPurpose, PhotoKind> = {
  product: {
    title: "Sacarle una foto",
    hint: "Centrá el producto en el recuadro",
    name: "",
    size: imageSizes.product,
  },
  deliveryNote: {
    title: "Sacarle una foto al remito",
    hint: "Encuadrá el remito entero, de frente",
    name: "Remito",
    size: imageSizes.document,
  },
  invoice: {
    title: "Sacarle una foto a la factura",
    hint: "Encuadrá la factura entera, de frente",
    name: "Factura de un proveedor",
    size: imageSizes.document,
  },
  notebook: {
    title: "Sacarle una foto al cuaderno",
    hint: "Encuadrá la hoja entera, de frente",
    name: "Hoja del cuaderno",
    size: imageSizes.document,
  },
  receipt: {
    title: "Sacarle una foto al comprobante",
    hint: "Encuadrá el comprobante entero, de frente",
    name: "Factura o comprobante",
    size: imageSizes.document,
  },
};
