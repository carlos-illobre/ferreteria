// RF-US-13 RNF-22 ADR-0034 §7: whether the photos of documents go to an AI, to whom, what they may carry and what it may do
// with them: as it is now in this installation, by the kind of account in use (Google's terms:
// https://aistudio.google.com/docs/terms). Without the server's answer, both cases.
import type { JSX } from "preact";
import type { PrivacyContact } from "@shared/privacy/types";

const sent =
  "las fotos de remitos, facturas, hojas del cuaderno y comprobantes, para que su inteligencia artificial las lea. Pueden tener nombres y CUIT de clientes y proveedores. Google las guarda un tiempo";
const mayUse = "puede usarlas para mejorar sus productos, y puede haber personas que las vean";
const doesNotUse = "no las usa para mejorar sus productos";

const texts = {
  off: "Las fotos de remitos, facturas, hojas del cuaderno y comprobantes no se mandan a ningún servicio de inteligencia artificial: los datos se cargan a mano.",
  free: `Con Google, ${sent}, ${mayUse}.`,
  paid: `Con Google, ${sent} para controlar que no se haga un mal uso, y ${doesNotUse}.`,
  unknown: `Si la lectura de fotos está encendida, con Google, ${sent}. Si la cuenta del negocio con Google es gratis, ${mayUse}; si es paga, ${doesNotUse}.`,
};

export const PhotosRead = ({
  contact,
}: {
  contact: PrivacyContact | null | undefined;
}): JSX.Element | null =>
  contact === undefined ? null : <li>{texts[contact === null ? "unknown" : contact.ai]}</li>;
