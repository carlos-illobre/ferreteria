// RF-US-13 RNF-22 ADR-0034 §7: whether the photos of documents go to an AI, to whom, what they may carry and what it may do
// with them: as it is now in this installation, by the provider in use (aiProviders). Without the
// server's answer, every case.
import type { JSX } from "preact";
import { aiProviders, type AiProvider } from "@shared/reading/aiProviders";
import type { PrivacyContact } from "@shared/privacy/types";
import type { AiUse } from "@shared/reading/types";

const photos = "las fotos de remitos, facturas, hojas del cuaderno y comprobantes";
const whatFor =
  "para que su inteligencia artificial las lea. Pueden tener nombres y CUIT de clientes y proveedores";

// The app does not know whether the account is free: both cases.
const doesText = ({ name, free, paid }: AiProvider): string =>
  free ? `Si la cuenta de ${name} es gratis, ${free}; si es paga, ${paid}` : `${name} ${paid}`;

const anyCase = (): string => {
  const all: AiProvider[] = Object.values(aiProviders);
  const names = new Intl.ListFormat("es-AR", { type: "disjunction" }).format(all.map(({ name }) => name));
  return `Si la lectura de fotos está encendida, con ${names}, ${photos}, ${whatFor}. ${all.map(doesText).join(". ")}.`;
};

const usedText = (ai: AiUse): string => {
  if (!ai)
    return "Las fotos de remitos, facturas, hojas del cuaderno y comprobantes no se mandan a ningún servicio de inteligencia artificial: los datos se cargan a mano.";
  const provider = aiProviders[ai.provider];
  return `Con ${provider.name}, ${photos}, ${whatFor}. ${doesText(provider)}.`;
};

export const PhotosRead = ({
  contact,
}: {
  contact: PrivacyContact | null | undefined;
}): JSX.Element | null =>
  contact === undefined ? null : <li>{contact ? usedText(contact.ai) : anyCase()}</li>;
