// Types of action of Productos (RF-AU-05, RF-AU-20, ADR-0050 §1.1; CU-06, RF-VE-10, RF-IN-11): a barcode and a
// photo saved or taken away. Sending the photo's file and the phone's scan write nothing: no entry (RF-AU-03).
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import { targetName } from "./targetName";

const group = "Productos";
const product = "un producto";

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "catalog.barcodeSaved",
    text: (entry) => `Cambió el código de barras de ${targetName(entry, "product", product)}`,
    group,
    icon: "barcode",
    tone: "plain",
  },
  {
    id: "catalog.barcodeRemoved",
    text: (entry) => `Quitó un código de barras de ${targetName(entry, "product", product)}`,
    group,
    icon: "scan-barcode",
    tone: "destructive",
  },
  {
    id: "catalog.photoSaved",
    text: (entry) => `Cambió la foto de ${targetName(entry, "product", product)}`,
    group,
    icon: "image",
    tone: "plain",
  },
  {
    id: "catalog.photoDeleted",
    text: (entry) => `Borró la foto de ${targetName(entry, "product", product)}`,
    group,
    icon: "camera",
    tone: "destructive",
  },
];
