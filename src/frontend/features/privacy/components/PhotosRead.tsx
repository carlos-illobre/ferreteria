// RF-US-13 RNF-22 ADR-0034 §7: whether the photos of documents go to an AI, to whom, what they may carry and what it may do
// with them: as it is now in this installation, by the provider and the kind of account in use (aiProviders). Without the
// server's answer, every case.
import type { JSX } from "preact";
import { aiProviders, type AiProvider } from "@shared/reading/aiProviders";
import type { PrivacyContact } from "@shared/privacy/types";
import type { AiUse } from "@shared/reading/types";

const photos = "las fotos de remitos, facturas, hojas del cuaderno y comprobantes";
const whatFor =
  "para que su inteligencia artificial las lea. Pueden tener nombres y CUIT de clientes y proveedores";

const caseText = ({ name, free, paid }: AiProvider): string =>
  free ? `${name}, si la cuenta es gratis, ${free.does}; si es paga, ${paid}` : `${name} ${paid}`;

const anyCase = (): string => {
  const all: AiProvider[] = Object.values(aiProviders);
  const names = new Intl.ListFormat("es-AR", { type: "disjunction" }).format(all.map(({ name }) => name));
  return `Si la lectura de fotos está encendida, con ${names}, ${photos}, ${whatFor}. ${all.map(caseText).join(". ")}.`;
};

const usedText = (ai: AiUse): string => {
  if (!ai)
    return "Las fotos de remitos, facturas, hojas del cuaderno y comprobantes no se mandan a ningún servicio de inteligencia artificial: los datos se cargan a mano.";
  const { name, free, paid }: AiProvider = aiProviders[ai.provider];
  const does = ai.plan === "free" && free ? `las guarda un tiempo, ${free.does}` : paid;
  return `Con ${name}, ${photos}, ${whatFor}. ${name} ${does}.`;
};

export const PhotosRead = ({
  contact,
}: {
  contact: PrivacyContact | null | undefined;
}): JSX.Element | null =>
  contact === undefined ? null : <li>{contact ? usedText(contact.ai) : anyCase()}</li>;
